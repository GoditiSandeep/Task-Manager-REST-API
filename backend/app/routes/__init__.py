from app.routes.admin_routes import admin_bp
from app.routes.ai_routes import ai_bp
from app.routes.auth_routes import auth_bp, profile_bp
from app.routes.docs_routes import docs_bp
from app.routes.meta_routes import meta_bp
from app.routes.task_routes import tasks_bp

__all__ = ["admin_bp", "auth_bp", "profile_bp", "tasks_bp", "meta_bp", "ai_bp", "docs_bp"]
