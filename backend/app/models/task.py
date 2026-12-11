from app.extensions import db
from app.models.category import task_tags
from app.utils.timezone import format_ist_iso, to_aware_utc, utcnow

PRIORITY_LEVELS = ("Low", "Medium", "High", "Critical")
STATUS_LEVELS = ("To Do", "In Progress", "Completed", "On Hold")
RECURRENCE_PATTERNS = ("none", "daily", "weekdays", "weekly", "monthly")


class Task(db.Model):
    __tablename__ = "tasks"
    __table_args__ = (
        db.Index("ix_tasks_user_status", "user_id", "status"),
        db.Index("ix_tasks_user_due_date", "user_id", "due_date"),
        db.Index("ix_tasks_user_priority", "user_id", "priority"),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    category_id = db.Column(db.Integer, db.ForeignKey("categories.id", ondelete="SET NULL"), nullable=True, index=True)
    project_id = db.Column(db.Integer, db.ForeignKey("projects.id", ondelete="SET NULL"), nullable=True, index=True)

    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=True, default="")
    priority = db.Column(db.String(20), nullable=False, default="Medium")
    status = db.Column(db.String(20), nullable=False, default="To Do")

    start_date = db.Column(db.DateTime(timezone=True), nullable=True)
    due_date = db.Column(db.DateTime(timezone=True), nullable=True)
    estimated_minutes = db.Column(db.Integer, nullable=True, default=30)
    actual_minutes = db.Column(db.Integer, nullable=True, default=0)

    is_recurring = db.Column(db.Boolean, nullable=False, default=False)
    recurrence_pattern = db.Column(db.String(20), nullable=False, default="none")
    is_archived = db.Column(db.Boolean, nullable=False, default=False, index=True)
    progress = db.Column(db.Integer, nullable=False, default=0)

    completed_at = db.Column(db.DateTime(timezone=True), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    user = db.relationship("User", back_populates="tasks")
    category = db.relationship("Category", back_populates="tasks")
    project = db.relationship("Project", back_populates="tasks")
    tags = db.relationship("Tag", secondary=task_tags, back_populates="tasks")
    subtasks = db.relationship(
        "Subtask",
        back_populates="task",
        cascade="all, delete-orphan",
        order_by="Subtask.position.asc(), Subtask.id.asc()",
    )
    comments = db.relationship(
        "Comment",
        back_populates="task",
        cascade="all, delete-orphan",
        order_by="Comment.created_at.desc()",
    )
    dependencies = db.relationship(
        "TaskDependency",
        foreign_keys="TaskDependency.task_id",
        back_populates="task",
        cascade="all, delete-orphan",
    )

    @property
    def is_overdue(self) -> bool:
        if self.status == "Completed" or self.is_archived or not self.due_date:
            return False
        due = to_aware_utc(self.due_date)
        return due < utcnow() if due else False

    def recalculate_progress(self) -> None:
        if self.status == "Completed":
            self.progress = 100
            return
        if self.subtasks:
            done_count = sum(1 for s in self.subtasks if s.is_completed)
            self.progress = round((done_count / len(self.subtasks)) * 100)
        elif self.status == "In Progress" and self.progress == 0:
            self.progress = 25

    def to_dict(self, include_details: bool = True) -> dict:
        data = {
            "id": self.id,
            "user_id": self.user_id,
            "category_id": self.category_id,
            "category": self.category.to_dict() if self.category else None,
            "project_id": self.project_id,
            "project": {"id": self.project.id, "name": self.project.name, "color": self.project.color}
            if self.project
            else None,
            "title": self.title,
            "description": self.description or "",
            "priority": self.priority,
            "status": self.status,
            "start_date": format_ist_iso(self.start_date),
            "due_date": format_ist_iso(self.due_date),
            "estimated_minutes": self.estimated_minutes,
            "actual_minutes": self.actual_minutes,
            "is_recurring": self.is_recurring,
            "recurrence_pattern": self.recurrence_pattern,
            "is_archived": self.is_archived,
            "is_overdue": self.is_overdue,
            "progress": self.progress,
            "completed_at": format_ist_iso(self.completed_at),
            "created_at": format_ist_iso(self.created_at),
            "updated_at": format_ist_iso(self.updated_at),
            "tags": [t.to_dict() for t in self.tags],
            "subtasks": [s.to_dict() for s in self.subtasks],
            "subtask_stats": {
                "total": len(self.subtasks),
                "completed": sum(1 for s in self.subtasks if s.is_completed),
            },
        }
        if include_details:
            data["dependency_ids"] = [d.depends_on_task_id for d in self.dependencies]
            data["comments_count"] = len(self.comments)
        return data


class Subtask(db.Model):
    __tablename__ = "subtasks"

    id = db.Column(db.Integer, primary_key=True)
    task_id = db.Column(db.Integer, db.ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False, index=True)
    title = db.Column(db.String(200), nullable=False)
    is_completed = db.Column(db.Boolean, nullable=False, default=False)
    position = db.Column(db.Integer, nullable=False, default=0)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    task = db.relationship("Task", back_populates="subtasks")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "task_id": self.task_id,
            "title": self.title,
            "is_completed": self.is_completed,
            "position": self.position,
            "created_at": format_ist_iso(self.created_at),
            "updated_at": format_ist_iso(self.updated_at),
        }


class TaskDependency(db.Model):
    __tablename__ = "task_dependencies"
    __table_args__ = (db.UniqueConstraint("task_id", "depends_on_task_id", name="uq_task_dependency"),)

    id = db.Column(db.Integer, primary_key=True)
    task_id = db.Column(db.Integer, db.ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False, index=True)
    depends_on_task_id = db.Column(db.Integer, db.ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    task = db.relationship("Task", foreign_keys=[task_id], back_populates="dependencies")


class Comment(db.Model):
    __tablename__ = "comments"

    id = db.Column(db.Integer, primary_key=True)
    task_id = db.Column(db.Integer, db.ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    content = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    task = db.relationship("Task", back_populates="comments")
    author = db.relationship("User")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "task_id": self.task_id,
            "user_id": self.user_id,
            "author_name": self.author.name if self.author else "User",
            "content": self.content,
            "created_at": format_ist_iso(self.created_at),
            "updated_at": format_ist_iso(self.updated_at),
        }
