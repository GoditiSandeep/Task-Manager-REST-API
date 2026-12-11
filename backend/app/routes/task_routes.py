from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from marshmallow import ValidationError
from sqlalchemy import case, or_
from app.extensions import db
from app.models import Category, Comment, Project, Subtask, Tag, Task
from app.schemas import BulkTaskUpdateSchema, SubtaskInputSchema, TaskCreateSchema, TaskUpdateSchema
from app.services.task_service import (
    create_task_for_user,
    duplicate_task_for_user,
    log_activity,
    update_task_for_user,
)
from app.utils.responses import error_response, success_response
from app.utils.timezone import utcnow

tasks_bp = Blueprint("tasks", __name__)


def _get_owned_task(task_id: int, user_id: int) -> Task | None:
    return Task.query.filter_by(id=task_id, user_id=user_id).first()


@tasks_bp.get("")
@jwt_required()
def list_tasks():
    user_id = int(get_jwt_identity())
    query = Task.query.filter_by(user_id=user_id)

    archived_param = request.args.get("is_archived", "false").lower()
    if archived_param in ("true", "1"):
        query = query.filter(Task.is_archived.is_(True))
    elif archived_param in ("false", "0"):
        query = query.filter(Task.is_archived.is_(False))

    status = request.args.get("status")
    if status:
        query = query.filter(Task.status == status)

    priority = request.args.get("priority")
    if priority:
        query = query.filter(Task.priority == priority)

    category_id = request.args.get("category_id", type=int)
    if category_id:
        query = query.filter(Task.category_id == category_id)

    project_id = request.args.get("project_id", type=int)
    if project_id:
        query = query.filter(Task.project_id == project_id)

    tag = request.args.get("tag")
    if tag:
        query = query.join(Task.tags).filter(db.func.lower(Tag.name) == tag.strip().lower())

    overdue_param = request.args.get("overdue")
    if overdue_param and overdue_param.lower() == "true":
        query = query.filter(
            Task.status != "Completed",
            Task.is_archived.is_(False),
            Task.due_date.isnot(None),
            Task.due_date < utcnow(),
        )

    search = request.args.get("search", "").strip()
    if search:
        pattern = f"%{search}%"
        query = query.filter(or_(Task.title.ilike(pattern), Task.description.ilike(pattern)))

    sort_by = request.args.get("sort_by", "created_at")
    sort_order = request.args.get("sort_order", "desc").lower()

    if sort_by == "priority":
        priority_expr = case(
            {"Critical": 4, "High": 3, "Medium": 2, "Low": 1},
            value=Task.priority,
            else_=0,
        )
        query = query.order_by(priority_expr.asc() if sort_order == "asc" else priority_expr.desc())
    else:
        allowed_sorts = {
            "created_at": Task.created_at,
            "updated_at": Task.updated_at,
            "due_date": Task.due_date,
            "title": Task.title,
            "status": Task.status,
            "progress": Task.progress,
        }
        col = allowed_sorts.get(sort_by, Task.created_at)
        query = query.order_by(col.asc() if sort_order == "asc" else col.desc())

    page = max(1, request.args.get("page", default=1, type=int))
    per_page = min(100, max(1, request.args.get("per_page", default=25, type=int)))

    pagination = query.paginate(page=page, per_page=per_page, error_out=False)
    items = [t.to_dict(include_details=True) for t in pagination.items]

    return success_response(
        data={"tasks": items},
        meta={
            "page": pagination.page,
            "per_page": pagination.per_page,
            "total": pagination.total,
            "pages": pagination.pages,
        },
    )


@tasks_bp.post("")
@jwt_required()
def create_task():
    user_id = int(get_jwt_identity())
    payload = request.get_json(silent=True) or {}
    try:
        data = TaskCreateSchema().load(payload)
    except ValidationError as err:
        return error_response("Validation failed", status=422, code="validation_error", details=err.messages)

    if data.get("category_id") is not None:
        cat = Category.query.filter_by(id=data["category_id"], user_id=user_id).first()
        if not cat:
            return error_response("Category not found.", status=404, code="category_not_found")

    if data.get("project_id") is not None:
        proj = Project.query.filter_by(id=data["project_id"], user_id=user_id).first()
        if not proj:
            return error_response("Project not found.", status=404, code="project_not_found")

    task = create_task_for_user(user_id, data)
    return success_response(data={"task": task.to_dict()}, message="Task created successfully.", status=201)


@tasks_bp.get("/<int:task_id>")
@jwt_required()
def get_task(task_id: int):
    user_id = int(get_jwt_identity())
    task = _get_owned_task(task_id, user_id)
    if not task:
        return error_response("Task not found.", status=404, code="task_not_found")
    return success_response(data={"task": task.to_dict(include_details=True)})


@tasks_bp.route("/<int:task_id>", methods=["PUT", "PATCH"])
@jwt_required()
def update_task(task_id: int):
    user_id = int(get_jwt_identity())
    task = _get_owned_task(task_id, user_id)
    if not task:
        return error_response("Task not found.", status=404, code="task_not_found")

    payload = request.get_json(silent=True) or {}
    schema = TaskCreateSchema() if request.method == "PUT" else TaskUpdateSchema()
    try:
        data = schema.load(payload)
    except ValidationError as err:
        return error_response("Validation failed", status=422, code="validation_error", details=err.messages)

    if data.get("category_id") is not None:
        cat = Category.query.filter_by(id=data["category_id"], user_id=user_id).first()
        if not cat:
            return error_response("Category not found.", status=404, code="category_not_found")

    if data.get("project_id") is not None:
        proj = Project.query.filter_by(id=data["project_id"], user_id=user_id).first()
        if not proj:
            return error_response("Project not found.", status=404, code="project_not_found")

    updated = update_task_for_user(task, data)
    return success_response(data={"task": updated.to_dict()}, message="Task updated successfully.")


@tasks_bp.delete("/<int:task_id>")
@jwt_required()
def delete_task(task_id: int):
    user_id = int(get_jwt_identity())
    task = _get_owned_task(task_id, user_id)
    if not task:
        return error_response("Task not found.", status=404, code="task_not_found")

    title = task.title
    db.session.delete(task)
    log_activity(user_id, "task_deleted", f"Deleted task '{title}'")
    db.session.commit()
    return success_response(message="Task deleted successfully.")


@tasks_bp.post("/<int:task_id>/duplicate")
@jwt_required()
def duplicate_task(task_id: int):
    user_id = int(get_jwt_identity())
    task = _get_owned_task(task_id, user_id)
    if not task:
        return error_response("Task not found.", status=404, code="task_not_found")

    copy_task = duplicate_task_for_user(task)
    return success_response(data={"task": copy_task.to_dict()}, message="Task duplicated.", status=201)


@tasks_bp.patch("/<int:task_id>/archive")
@jwt_required()
def archive_task(task_id: int):
    user_id = int(get_jwt_identity())
    task = _get_owned_task(task_id, user_id)
    if not task:
        return error_response("Task not found.", status=404, code="task_not_found")
    task.is_archived = True
    log_activity(user_id, "task_archived", f"Archived task '{task.title}'", task_id=task.id)
    db.session.commit()
    return success_response(data={"task": task.to_dict()}, message="Task archived.")


@tasks_bp.patch("/<int:task_id>/restore")
@jwt_required()
def restore_task(task_id: int):
    user_id = int(get_jwt_identity())
    task = _get_owned_task(task_id, user_id)
    if not task:
        return error_response("Task not found.", status=404, code="task_not_found")
    task.is_archived = False
    log_activity(user_id, "task_restored", f"Restored task '{task.title}'", task_id=task.id)
    db.session.commit()
    return success_response(data={"task": task.to_dict()}, message="Task restored.")


@tasks_bp.post("/bulk-update")
@jwt_required()
def bulk_update_tasks():
    user_id = int(get_jwt_identity())
    payload = request.get_json(silent=True) or {}
    try:
        data = BulkTaskUpdateSchema().load(payload)
    except ValidationError as err:
        return error_response("Validation failed", status=422, code="validation_error", details=err.messages)

    tasks = Task.query.filter(Task.user_id == user_id, Task.id.in_(data["task_ids"])).all()
    if not tasks:
        return error_response("No matching tasks found.", status=404, code="tasks_not_found")

    update_fields = {k: v for k, v in data.items() if k != "task_ids"}
    for task in tasks:
        update_task_for_user(task, update_fields)

    return success_response(
        data={"updated_count": len(tasks), "tasks": [t.to_dict() for t in tasks]},
        message=f"Updated {len(tasks)} tasks.",
    )


@tasks_bp.post("/<int:task_id>/subtasks")
@jwt_required()
def add_subtask(task_id: int):
    user_id = int(get_jwt_identity())
    task = _get_owned_task(task_id, user_id)
    if not task:
        return error_response("Task not found.", status=404, code="task_not_found")

    payload = request.get_json(silent=True) or {}
    try:
        data = SubtaskInputSchema().load(payload)
    except ValidationError as err:
        return error_response("Validation failed", status=422, code="validation_error", details=err.messages)

    sub = Subtask(
        task_id=task.id,
        title=data["title"].strip(),
        is_completed=bool(data.get("is_completed", False)),
        position=len(task.subtasks),
    )
    db.session.add(sub)
    db.session.flush()
    task.recalculate_progress()
    db.session.commit()
    return success_response(data={"subtask": sub.to_dict(), "task": task.to_dict()}, status=201)


@tasks_bp.patch("/<int:task_id>/subtasks/<int:subtask_id>")
@jwt_required()
def toggle_subtask(task_id: int, subtask_id: int):
    user_id = int(get_jwt_identity())
    task = _get_owned_task(task_id, user_id)
    if not task:
        return error_response("Task not found.", status=404, code="task_not_found")

    sub = Subtask.query.filter_by(id=subtask_id, task_id=task.id).first()
    if not sub:
        return error_response("Subtask not found.", status=404, code="subtask_not_found")

    payload = request.get_json(silent=True) or {}
    if "title" in payload and isinstance(payload["title"], str) and payload["title"].strip():
        sub.title = payload["title"].strip()[:200]
    if "is_completed" in payload:
        sub.is_completed = bool(payload["is_completed"])

    task.recalculate_progress()
    db.session.commit()
    return success_response(data={"subtask": sub.to_dict(), "task": task.to_dict()})


@tasks_bp.delete("/<int:task_id>/subtasks/<int:subtask_id>")
@jwt_required()
def delete_subtask(task_id: int, subtask_id: int):
    user_id = int(get_jwt_identity())
    task = _get_owned_task(task_id, user_id)
    if not task:
        return error_response("Task not found.", status=404, code="task_not_found")

    sub = Subtask.query.filter_by(id=subtask_id, task_id=task.id).first()
    if not sub:
        return error_response("Subtask not found.", status=404, code="subtask_not_found")

    db.session.delete(sub)
    db.session.flush()
    task.recalculate_progress()
    db.session.commit()
    return success_response(data={"task": task.to_dict()}, message="Subtask deleted.")


@tasks_bp.get("/<int:task_id>/comments")
@jwt_required()
def list_comments(task_id: int):
    user_id = int(get_jwt_identity())
    task = _get_owned_task(task_id, user_id)
    if not task:
        return error_response("Task not found.", status=404, code="task_not_found")
    return success_response(data={"comments": [c.to_dict() for c in task.comments]})


@tasks_bp.post("/<int:task_id>/comments")
@jwt_required()
def add_comment(task_id: int):
    user_id = int(get_jwt_identity())
    task = _get_owned_task(task_id, user_id)
    if not task:
        return error_response("Task not found.", status=404, code="task_not_found")

    payload = request.get_json(silent=True) or {}
    content = (payload.get("content") or "").strip()
    if not content:
        return error_response("Comment content is required.", status=422, code="validation_error")

    comment = Comment(task_id=task.id, user_id=user_id, content=content[:1000])
    db.session.add(comment)
    log_activity(user_id, "comment_added", f"Added note on '{task.title}'", task_id=task.id)
    db.session.commit()
    return success_response(data={"comment": comment.to_dict()}, status=201)
