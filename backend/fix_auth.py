with open(r"C:\Users\admin\Desktop\Task-Manager-REST-API\Task-Manager-REST-API\backend\app\routes\auth_routes.py", "r") as f:
    content = f.read()

# Replace broken /refresh route + OTP verify code with correct /refresh route
old = '''@auth_bp.post("/refresh")
@rate_limit()

@rate_limit()


    payload = request.get_json(silent=True) or {}
    try:
        data = OtpVerifySchema().load(payload)
    except ValidationError as err:
        return error_response("Validation failed", status=422, code="validation_error", details=err.messages)

    email = data["email"].strip().lower()
    otp_token = data["otp"].strip()

    # Only allow the configured admin email
    if email != ADMIN_EMAIL.lower():
        return error_response("Invalid admin email.", status=400, code="invalid_admin_email")

    user = User.query.filter_by(email=email, role="SUPER_ADMIN").first()
    if not user:
        return error_response("Admin account not found.", status=404, code="admin_not_found")

    # Verify OTP
    if not user.otp_token or user.otp_token != otp_token:
        return error_response("Invalid OTP.", status=400, code="invalid_otp")

    if not user.otp_expiry or user.otp_expiry < utcnow():
        return error_response("OTP expired. Please request a new one.", status=400, code="otp_expired")

    if user.is_admin_otp_verified:
        return error_response("OTP already used. Please request a new one.", status=400, code="otp_already_used")

    # Mark OTP as verified and clear it
    user.is_admin_otp_verified = True
    user.otp_token = None
    user.otp_expiry = None
    db.session.commit()

    log_activity(user.id, "admin_login_otp", "Admin logged in via OTP verification", entity_type="auth")
    db.session.commit()

    tokens = _issue_tokens(user)
    return success_response(
        data={"user": user.to_dict(), **tokens},
        message="Logged in successfully.",
        status=200,
    )


@auth_bp.post("/demo-sandbox")
    """Create a fresh ephemeral demo user with realistic sample tasks (no hardcoded password)."""'''

new = '''@auth_bp.post("/refresh")
@rate_limit()
def refresh():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    if not user:
        return error_response("User not found.", status=404, code="user_not_found")
    new_access = create_access_token(identity=str(user.id))
    return success_response(data={"access_token": new_access, "token_type": "Bearer"})


@auth_bp.post("/demo-sandbox")
@rate_limit()
def demo_sandbox():
    """Create a fresh ephemeral demo user with realistic sample tasks (no hardcoded password)."""'''

if old in content:
    content = content.replace(old, new)
    with open(r"C:\Users\admin\Desktop\Task-Manager-REST-API\Task-Manager-REST-API\backend\app\routes\auth_routes.py", "w") as f:
        f.write(content)
    print("SUCCESS: Fixed auth_routes.py")
else:
    print("FAILED: Could not find the old text in the file")