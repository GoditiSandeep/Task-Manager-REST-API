from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from app.extensions import db
from app.models import User
from app.services.ai_service import (
    breakdown_task_title,
    generate_tasks_from_prompt,
    generate_user_recommendations,
    get_ai_status,
)
from app.utils.responses import error_response, success_response

ai_bp = Blueprint("ai", __name__)


@ai_bp.get("/status")
@jwt_required()
def ai_status():
    return success_response(data=get_ai_status())


@ai_bp.post("/generate-tasks")
@jwt_required()
def ai_generate_tasks():
    payload = request.get_json(silent=True) or {}
    goal = (payload.get("prompt") or payload.get("goal") or "").strip()
    if len(goal) < 4:
        return error_response("Please describe your goal (at least 4 characters).", status=422, code="validation_error")

    result = generate_tasks_from_prompt(goal)
    return success_response(data=result)


@ai_bp.post("/breakdown")
@jwt_required()
def ai_breakdown():
    payload = request.get_json(silent=True) or {}
    title = (payload.get("title") or "").strip()
    description = (payload.get("description") or "").strip()
    if not title:
        return error_response("Task title is required.", status=422, code="validation_error")

    result = breakdown_task_title(title, description)
    return success_response(data=result)


@ai_bp.get("/recommendations")
@jwt_required()
def ai_recommendations():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    daily_goal = user.daily_goal if user else 5
    result = generate_user_recommendations(user_id, daily_goal=daily_goal)
    return success_response(data=result)
