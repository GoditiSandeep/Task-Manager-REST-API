from datetime import timedelta
from app.extensions import db
from app.models import ActivityLog, Notification, Subtask, Tag, Task, TaskDependency
from app.utils.timezone import to_aware_utc, utcnow


def log_activity(user_id: int, action: str, details: str, task_id: int | None = None, entity_type: str = "task") -> None:
    db.session.add(
        ActivityLog(
            user_id=user_id,
            task_id=task_id,
            action=action,
            entity_type=entity_type,
            details=details[:500],
        )
    )


def create_notification(user_id: int, title: str, message: str, notif_type: str = "info", task_id: int | None = None) -> None:
    db.session.add(
        Notification(
            user_id=user_id,
            task_id=task_id,
            type=notif_type,
            title=title[:160],
            message=message[:500],
        )
    )


def resolve_tags(user_id: int, tag_names: list[str]) -> list[Tag]:
    resolved: list[Tag] = []
    seen = set()
    palette = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6"]
    for raw in tag_names:
        clean = raw.strip()
        if not clean or clean.lower() in seen:
            continue
        seen.add(clean.lower())
        tag = Tag.query.filter(Tag.user_id == user_id, db.func.lower(Tag.name) == clean.lower()).first()
        if not tag:
            tag = Tag(user_id=user_id, name=clean[:50], color=palette[len(resolved) % len(palette)])
            db.session.add(tag)
            db.session.flush()
        resolved.append(tag)
    return resolved


def _next_recurrence_due(current_due, pattern: str):
    base = to_aware_utc(current_due) or utcnow()
    if pattern == "daily":
        return base + timedelta(days=1)
    if pattern == "weekdays":
        nxt = base + timedelta(days=1)
        while nxt.weekday() >= 5:
            nxt += timedelta(days=1)
        return nxt
    if pattern == "weekly":
        return base + timedelta(weeks=1)
    if pattern == "monthly":
        return base + timedelta(days=30)
    return None


def create_task_for_user(user_id: int, payload: dict) -> Task:
    task = Task(
        user_id=user_id,
        category_id=payload.get("category_id"),
        project_id=payload.get("project_id"),
        title=payload["title"].strip(),
        description=payload.get("description") or "",
        priority=payload.get("priority", "Medium"),
        status=payload.get("status", "To Do"),
        start_date=to_aware_utc(payload.get("start_date")),
        due_date=to_aware_utc(payload.get("due_date")),
        estimated_minutes=payload.get("estimated_minutes"),
        actual_minutes=payload.get("actual_minutes", 0),
        is_recurring=bool(payload.get("is_recurring", False)),
        recurrence_pattern=payload.get("recurrence_pattern", "none"),
        progress=payload.get("progress", 0),
    )

    if task.status == "Completed":
        task.completed_at = utcnow()
        task.progress = 100

    if payload.get("tags"):
        task.tags = resolve_tags(user_id, payload["tags"])

    for idx, st in enumerate(payload.get("subtasks", [])):
        task.subtasks.append(
            Subtask(
                title=st["title"].strip(),
                is_completed=bool(st.get("is_completed", False)),
                position=st.get("position", idx),
            )
        )

    task.recalculate_progress()
    db.session.add(task)
    db.session.flush()

    for dep_id in payload.get("dependency_ids", []):
        if dep_id != task.id:
            dep_task = Task.query.filter_by(id=dep_id, user_id=user_id).first()
            if dep_task:
                db.session.add(TaskDependency(task_id=task.id, depends_on_task_id=dep_task.id))

    log_activity(user_id, "task_created", f"Created task '{task.title}'", task_id=task.id)
    db.session.commit()
    return task


def update_task_for_user(task: Task, payload: dict) -> Task:
    prev_status = task.status
    simple_fields = [
        "title",
        "description",
        "category_id",
        "project_id",
        "priority",
        "status",
        "estimated_minutes",
        "actual_minutes",
        "is_recurring",
        "recurrence_pattern",
        "is_archived",
        "progress",
    ]
    for field in simple_fields:
        if field in payload:
            val = payload[field]
            if field == "title" and isinstance(val, str):
                val = val.strip()
            setattr(task, field, val)

    if "start_date" in payload:
        task.start_date = to_aware_utc(payload["start_date"])
    if "due_date" in payload:
        task.due_date = to_aware_utc(payload["due_date"])

    if "tags" in payload:
        task.tags = resolve_tags(task.user_id, payload["tags"])

    if "dependency_ids" in payload:
        TaskDependency.query.filter_by(task_id=task.id).delete()
        for dep_id in payload["dependency_ids"]:
            if dep_id != task.id:
                dep_task = Task.query.filter_by(id=dep_id, user_id=task.user_id).first()
                if dep_task:
                    db.session.add(TaskDependency(task_id=task.id, depends_on_task_id=dep_task.id))

    if task.status == "Completed" and prev_status != "Completed":
        task.completed_at = utcnow()
        task.progress = 100
        create_notification(
            task.user_id,
            "Task Completed",
            f"Great work! '{task.title}' has been marked as completed.",
            notif_type="completed",
            task_id=task.id,
        )
        log_activity(task.user_id, "task_completed", f"Completed task '{task.title}'", task_id=task.id)

        if task.is_recurring and task.recurrence_pattern != "none":
            next_due = _next_recurrence_due(task.due_date, task.recurrence_pattern)
            next_task = Task(
                user_id=task.user_id,
                category_id=task.category_id,
                project_id=task.project_id,
                title=task.title,
                description=task.description,
                priority=task.priority,
                status="To Do",
                start_date=utcnow(),
                due_date=next_due,
                estimated_minutes=task.estimated_minutes,
                is_recurring=True,
                recurrence_pattern=task.recurrence_pattern,
                progress=0,
            )
            next_task.tags = list(task.tags)
            db.session.add(next_task)
    elif task.status != "Completed":
        task.completed_at = None
        if "progress" not in payload:
            task.recalculate_progress()
        log_activity(task.user_id, "task_updated", f"Updated task '{task.title}'", task_id=task.id)

    db.session.commit()
    return task


def duplicate_task_for_user(task: Task) -> Task:
    copy_task = Task(
        user_id=task.user_id,
        category_id=task.category_id,
        project_id=task.project_id,
        title=f"{task.title} (Copy)"[:200],
        description=task.description,
        priority=task.priority,
        status="To Do",
        start_date=task.start_date,
        due_date=task.due_date,
        estimated_minutes=task.estimated_minutes,
        actual_minutes=0,
        is_recurring=task.is_recurring,
        recurrence_pattern=task.recurrence_pattern,
        progress=0,
    )
    copy_task.tags = list(task.tags)
    for st in task.subtasks:
        copy_task.subtasks.append(Subtask(title=st.title, is_completed=False, position=st.position))
    db.session.add(copy_task)
    db.session.flush()
    log_activity(task.user_id, "task_duplicated", f"Duplicated task '{task.title}'", task_id=copy_task.id)
    db.session.commit()
    return copy_task


def sync_deadline_notifications(user_id: int) -> None:
    """Create non-duplicate notifications for overdue or 24-hour upcoming deadlines."""
    now = utcnow()
    soon = now + timedelta(hours=24)
    active_tasks = Task.query.filter(
        Task.user_id == user_id,
        Task.is_archived.is_(False),
        Task.status != "Completed",
        Task.due_date.isnot(None),
    ).all()

    for task in active_tasks:
        due = to_aware_utc(task.due_date)
        if not due:
            continue
        if due < now:
            exists = Notification.query.filter_by(user_id=user_id, task_id=task.id, type="overdue").first()
            if not exists:
                create_notification(
                    user_id,
                    "Overdue Task",
                    f"'{task.title}' passed its deadline. Consider reprioritizing or rescheduling.",
                    notif_type="overdue",
                    task_id=task.id,
                )
        elif due <= soon:
            exists = Notification.query.filter_by(user_id=user_id, task_id=task.id, type="deadline").first()
            if not exists:
                create_notification(
                    user_id,
                    "Upcoming Deadline",
                    f"'{task.title}' is due within the next 24 hours.",
                    notif_type="deadline",
                    task_id=task.id,
                )
    db.session.commit()
