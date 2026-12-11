from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from marshmallow import ValidationError
from sqlalchemy import text
from app.extensions import db
from app.models import ActivityLog, Category, Notification, Project, Tag, User
from app.schemas import CategoryCreateSchema, ProjectCreateSchema
from app.services.analytics_service import compute_analytics, compute_dashboard_stats
from app.services.task_service import log_activity, sync_deadline_notifications
from app.utils.responses import error_response, success_response
from app.utils.timezone import format_ist_iso, now_ist

meta_bp = Blueprint("meta", __name__)


@meta_bp.get("/health")
def health_check():
    db_ok = True
    try:
        db.session.execute(text("SELECT 1"))
    except Exception:
        db_ok = False
    return success_response(
        data={
            "status": "healthy" if db_ok else "degraded",
            "database": "connected" if db_ok else "error",
            "timezone": "Asia/Kolkata",
            "server_time_ist": format_ist_iso(now_ist()),
        }
    )


@meta_bp.get("/dashboard/stats")
@jwt_required()
def dashboard_stats():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    daily_goal = user.daily_goal if user else 5
    sync_deadline_notifications(user_id)
    stats = compute_dashboard_stats(user_id, daily_goal=daily_goal)
    return success_response(data=stats)


@meta_bp.get("/analytics")
@jwt_required()
def analytics():
    user_id = int(get_jwt_identity())
    data = compute_analytics(user_id)
    return success_response(data=data)


@meta_bp.get("/categories")
@jwt_required()
def list_categories():
    user_id = int(get_jwt_identity())
    categories = Category.query.filter_by(user_id=user_id).order_by(Category.name.asc()).all()
    return success_response(data={"categories": [c.to_dict() for c in categories]})


@meta_bp.post("/categories")
@jwt_required()
def create_category():
    user_id = int(get_jwt_identity())
    payload = request.get_json(silent=True) or {}
    try:
        data = CategoryCreateSchema().load(payload)
    except ValidationError as err:
        return error_response("Validation failed", status=422, code="validation_error", details=err.messages)

    name = data["name"].strip()
    if Category.query.filter(Category.user_id == user_id, db.func.lower(Category.name) == name.lower()).first():
        return error_response("Category already exists.", status=409, code="category_exists")

    category = Category(user_id=user_id, name=name, color=data["color"], icon=data["icon"])
    db.session.add(category)
    log_activity(user_id, "category_created", f"Created category '{name}'", entity_type="category")
    db.session.commit()
    return success_response(data={"category": category.to_dict()}, message="Category created.", status=201)


@meta_bp.delete("/categories/<int:category_id>")
@jwt_required()
def delete_category(category_id: int):
    user_id = int(get_jwt_identity())
    category = Category.query.filter_by(id=category_id, user_id=user_id).first()
    if not category:
        return error_response("Category not found.", status=404, code="category_not_found")
    db.session.delete(category)
    db.session.commit()
    return success_response(message="Category deleted.")


@meta_bp.get("/tags")
@jwt_required()
def list_tags():
    user_id = int(get_jwt_identity())
    tags = Tag.query.filter_by(user_id=user_id).order_by(Tag.name.asc()).all()
    return success_response(data={"tags": [t.to_dict() for t in tags]})


@meta_bp.get("/projects")
@jwt_required()
def list_projects():
    user_id = int(get_jwt_identity())
    projects = Project.query.filter_by(user_id=user_id).order_by(Project.created_at.desc()).all()
    return success_response(data={"projects": [p.to_dict() for p in projects]})


@meta_bp.post("/projects")
@jwt_required()
def create_project():
    user_id = int(get_jwt_identity())
    payload = request.get_json(silent=True) or {}
    try:
        data = ProjectCreateSchema().load(payload)
    except ValidationError as err:
        return error_response("Validation failed", status=422, code="validation_error", details=err.messages)

    project = Project(
        user_id=user_id,
        name=data["name"].strip(),
        description=data.get("description") or "",
        color=data["color"],
        status=data["status"],
    )
    db.session.add(project)
    log_activity(user_id, "project_created", f"Created project '{project.name}'", entity_type="project")
    db.session.commit()
    return success_response(data={"project": project.to_dict()}, message="Project created.", status=201)


@meta_bp.delete("/projects/<int:project_id>")
@jwt_required()
def delete_project(project_id: int):
    user_id = int(get_jwt_identity())
    project = Project.query.filter_by(id=project_id, user_id=user_id).first()
    if not project:
        return error_response("Project not found.", status=404, code="project_not_found")
    db.session.delete(project)
    db.session.commit()
    return success_response(message="Project deleted.")


@meta_bp.get("/notifications")
@jwt_required()
def list_notifications():
    user_id = int(get_jwt_identity())
    sync_deadline_notifications(user_id)
    notifications = (
        Notification.query.filter_by(user_id=user_id)
        .order_by(Notification.created_at.desc())
        .limit(40)
        .all()
    )
    unread_count = sum(1 for n in notifications if not n.is_read)
    return success_response(
        data={
            "notifications": [n.to_dict() for n in notifications],
            "unread_count": unread_count,
        }
    )


@meta_bp.patch("/notifications/<int:notif_id>/read")
@jwt_required()
def mark_notification_read(notif_id: int):
    user_id = int(get_jwt_identity())
    notif = Notification.query.filter_by(id=notif_id, user_id=user_id).first()
    if not notif:
        return error_response("Notification not found.", status=404, code="notification_not_found")
    notif.is_read = True
    db.session.commit()
    return success_response(data={"notification": notif.to_dict()})


@meta_bp.post("/notifications/read-all")
@jwt_required()
def mark_all_notifications_read():
    user_id = int(get_jwt_identity())
    Notification.query.filter_by(user_id=user_id, is_read=False).update({"is_read": True})
    db.session.commit()
    return success_response(message="All notifications marked as read.")


@meta_bp.get("/activity")
@jwt_required()
def list_activity():
    user_id = int(get_jwt_identity())
    logs = (
        ActivityLog.query.filter_by(user_id=user_id)
        .order_by(ActivityLog.created_at.desc())
        .limit(50)
        .all()
    )
    return success_response(data={"activities": [a.to_dict() for a in logs]})
