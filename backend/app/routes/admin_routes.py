from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from app.extensions import db
from app.models import User, Task, ActivityLog
from app.utils.responses import error_response, success_response
from app.utils.timezone import format_ist_iso, utcnow

admin_bp = Blueprint("admin", __name__)

SUPER_ADMIN_ROLE = "SUPER_ADMIN"


def require_super_admin(fn):
    """Decorator to restrict access to SUPER_ADMIN users only."""

    @jwt_required()
    def wrapper(*args, **kwargs):
        user_id = int(get_jwt_identity())
        user = db.session.get(User, user_id)
        if not user:
            return error_response("User not found.", status=404, code="user_not_found")
        if user.role != SUPER_ADMIN_ROLE:
            return error_response(
                "Admin access required. SUPER_ADMIN privileges needed.",
                status=403,
                code="admin_required",
            )
        return fn(*args, **kwargs)

    wrapper.__name__ = fn.__name__
    return wrapper


@admin_bp.get("/users")
@require_super_admin
def list_users():
    """List all users (admin only)."""
    users = User.query.order_by(User.created_at.desc()).all()
    return success_response(
        data={
            "users": [u.to_dict() for u in users],
            "total": len(users),
        }
    )


@admin_bp.get("/users/<int:user_id>")
@require_super_admin
def get_user(user_id: int):
    """Get a specific user by ID (admin only)."""
    user = db.session.get(User, user_id)
    if not user:
        return error_response("User not found.", status=404, code="user_not_found")
    return success_response(data={"user": user.to_dict()})


@admin_bp.get("/tasks")
@require_super_admin
def list_all_tasks():
    """View all tasks across all users (admin only)."""
    page = max(1, request.args.get("page", default=1, type=int))
    per_page = min(100, max(1, request.args.get("per_page", default=25, type=int)))

    query = Task.query.order_by(Task.created_at.desc())
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)

    return success_response(
        data={
            "tasks": [t.to_dict(include_details=True) for t in pagination.items],
        },
        meta={
            "page": pagination.page,
            "per_page": pagination.per_page,
            "total": pagination.total,
            "pages": pagination.pages,
        },
    )


@admin_bp.get("/stats")
@require_super_admin
def admin_stats():
    """Admin dashboard statistics (admin only)."""
    total_users = User.query.count()
    total_tasks = Task.query.count()
    completed_tasks = Task.query.filter_by(status="Completed").count()
    pending_tasks = total_tasks - completed_tasks
    overdue_tasks = sum(1 for t in Task.query.all() if t.is_overdue)

    recent_activities = (
        ActivityLog.query.order_by(ActivityLog.created_at.desc())
        .limit(10)
        .all()
    )

    return success_response(
        data={
            "total_users": total_users,
            "total_tasks": total_tasks,
            "completed_tasks": completed_tasks,
            "pending_tasks": pending_tasks,
            "overdue_tasks": overdue_tasks,
            "recent_activity": [a.to_dict() for a in recent_activities],
        }
    )