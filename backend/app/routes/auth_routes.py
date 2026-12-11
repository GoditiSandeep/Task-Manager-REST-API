import os
import secrets
from datetime import timedelta, datetime
from email.message import EmailMessage
import smtplib

from flask import Blueprint, current_app, request, jsonify
from flask_jwt_extended import (
    create_access_token,
    create_refresh_token,
    get_jwt,
    get_jwt_identity,
    jwt_required,
)
from marshmallow import ValidationError
from app.extensions import db
from app.utils.timezone import utcnow
from app.models import TokenBlocklist, User
from app.schemas import (
    ChangePasswordSchema,
    LoginSchema,
    OtpRequestSchema,
    OtpVerifySchema,
    ProfileUpdateSchema,
    RegisterSchema,
)
from app.services.seed_service import ensure_default_categories, seed_sample_workspace
from app.services.task_service import log_activity
from app.utils.rate_limit import rate_limit
from app.utils.responses import error_response, success_response

auth_bp = Blueprint("auth", __name__)
profile_bp = Blueprint("profile", __name__)


def _issue_tokens(user: User) -> dict:
    identity = str(user.id)
    return {
        "access_token": create_access_token(identity=identity),
        "refresh_token": create_refresh_token(identity=identity),
        "token_type": "Bearer",
    }


def _generate_otp() -> str:
    """Generate a cryptographically secure 6-digit OTP."""
    return f"{secrets.randbelow(1000000):06d}"


def _send_otp_email(email: str, otp_token: str) -> None:
    """Send OTP via SMTP. Silently fails if SMTP not configured."""
    smtp_host = current_app.config.get("SMTP_HOST", "")
    smtp_port = int(current_app.config.get("SMTP_PORT", "587"))
    smtp_user = current_app.config.get("SMTP_USER", "")
    smtp_password = current_app.config.get("SMTP_PASSWORD", "")

    if not smtp_host or not smtp_user or not smtp_password:
        current_app.logger.warning(
            "SMTP not configured; OTP will not be emailed. OTP for %s: %s",
            email,
            otp_token,
        )
        return

    msg = EmailMessage()
    msg["Subject"] = "Admin Login OTP Verification"
    msg["From"] = smtp_user
    msg["To"] = email
    msg.set_content(
        f"Your admin OTP verification code is: {otp_token}\n"
        f"This code expires in {ADMIN_OTP_EXPIRY_MINUTES} minutes and can only be used once.\n"
        f"Do not share this code with anyone."
    )

    try:
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            server.starttls()
            server.login(smtp_user, smtp_password)
            server.send_message(msg)
    except Exception as exc:
        current_app.logger.warning("Failed to send OTP email: %s", exc)


@auth_bp.post("/register")
@rate_limit()
def register():
    payload = request.get_json(silent=True) or {}
    try:
        data = RegisterSchema().load(payload)
    except ValidationError as err:
        return error_response("Validation failed", status=422, code="validation_error", details=err.messages)

    email = data["email"].strip().lower()
    if User.query.filter_by(email=email).first():
        return error_response("An account with this email already exists.", status=409, code="email_exists")

    username = data.get("username", "").strip() if data.get("username") else None
    if username and User.query.filter_by(username=username).first():
        return error_response("Username is already taken.", status=409, code="username_exists")

    # Public registration can never assign admin role - role is always "user"
    user = User(
        name=data["name"].strip(),
        username=username,
        email=email,
        timezone=data.get("timezone", "Asia/Kolkata"),
        preferred_language=data.get("preferred_language", "en"),
        role="user",
    )
    user.set_password(data["password"])
    db.session.add(user)
    db.session.flush()

    ensure_default_categories(user.id)
    log_activity(user.id, "user_registered", f"Registered account for {user.email}", entity_type="auth")
    db.session.commit()

    tokens = _issue_tokens(user)
    return success_response(
        data={"user": user.to_dict(), **tokens},
        message="Account registered successfully.",
        status=201,
    )


@auth_bp.post("/login")
@rate_limit()
def login():
    payload = request.get_json(silent=True) or {}
    try:
        data = LoginSchema().load(payload)
    except ValidationError as err:
        return error_response("Validation failed", status=422, code="validation_error", details=err.messages)

    login_identifier = data["email"].strip().lower()
    # Allow login with either username or email
    user = User.query.filter_by(email=login_identifier).first()
    if not user:
        user = User.query.filter_by(username=login_identifier).first()
    if not user or not user.check_password(data["password"]):
        return error_response("Invalid email/username or password.", status=401, code="invalid_credentials")

    log_activity(user.id, "user_login", "Signed in to workspace", entity_type="auth")
    db.session.commit()

    tokens = _issue_tokens(user)
    return success_response(
        data={"user": user.to_dict(), **tokens},
        message="Signed in successfully.",
    )


@auth_bp.post("/demo-sandbox")
@rate_limit()
def demo_sandbox():
    """Create a fresh ephemeral demo user with realistic sample tasks (no hardcoded password)."""
    suffix = secrets.token_hex(4)
    random_secret = secrets.token_urlsafe(16)
    user = User(
        name="Aarav Sharma (Demo)",
        email=f"demo.{suffix}@sandbox.taskmanager.local",
        timezone="Asia/Kolkata",
        preferred_language="en",
        daily_goal=5,
        bio="Interactive evaluation sandbox workspace in IST.",
        is_demo=True,
    )
    user.set_password(random_secret)
    db.session.add(user)
    db.session.flush()

    seed_sample_workspace(user.id)
    tokens = _issue_tokens(user)
    return success_response(
        data={"user": user.to_dict(), **tokens},
        message="Sandbox demo workspace initialized.",
        status=201,
    )


@auth_bp.post("/refresh")
@jwt_required(refresh=True)
def refresh():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    if not user:
        return error_response("User not found.", status=404, code="user_not_found")
    new_access = create_access_token(identity=str(user.id))
    return success_response(data={"access_token": new_access, "token_type": "Bearer"})


@auth_bp.post("/logout")
@jwt_required()
def logout():
    claims = get_jwt()
    user_id = int(get_jwt_identity())
    db.session.add(
        TokenBlocklist(
            jti=claims["jti"],
            token_type=claims.get("type", "access"),
            user_id=user_id,
        )
    )
    log_activity(user_id, "user_logout", "Signed out from workspace", entity_type="auth")
    db.session.commit()
    return success_response(message="Logged out successfully.")


@auth_bp.get("/me")
@jwt_required()
def me():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    if not user:
        return error_response("User not found.", status=404, code="user_not_found")
    return success_response(data={"user": user.to_dict()})


@profile_bp.get("")
@jwt_required()
def get_profile():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    if not user:
        return error_response("User not found.", status=404, code="user_not_found")
    return success_response(data={"user": user.to_dict()})


@profile_bp.patch("")
@jwt_required()
def update_profile():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    if not user:
        return error_response("User not found.", status=404, code="user_not_found")

    payload = request.get_json(silent=True) or {}
    try:
        data = ProfileUpdateSchema().load(payload)
    except ValidationError as err:
        return error_response("Validation failed", status=422, code="validation_error", details=err.messages)

    for key in ("name", "timezone", "preferred_language", "daily_goal", "bio", "avatar_color"):
        if key in data:
            val = data[key].strip() if isinstance(data[key], str) and key == "name" else data[key]
            setattr(user, key, val)

    log_activity(user.id, "profile_updated", "Updated profile preferences", entity_type="profile")
    db.session.commit()
    return success_response(data={"user": user.to_dict()}, message="Profile updated successfully.")


@profile_bp.post("/change-password")
@jwt_required()
def change_password():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    if not user:
        return error_response("User not found.", status=404, code="user_not_found")

    payload = request.get_json(silent=True) or {}
    try:
        data = ChangePasswordSchema().load(payload)
    except ValidationError as err:
        return error_response("Validation failed", status=422, code="validation_error", details=err.messages)

    if not user.check_password(data["current_password"]):
        return error_response("Current password is incorrect.", status=400, code="incorrect_password")

    user.set_password(data["new_password"])
    log_activity(user.id, "password_changed", "Changed account password", entity_type="security")
    db.session.commit()
    return success_response(message="Password updated successfully.")
