with open(r"C:\Users\admin\Desktop\Task-Manager-REST-API\Task-Manager-REST-API\backend\app\routes\auth_routes.py", "r") as f:
    content = f.read()

# Remove duplicate /refresh route (the wrong one without @jwt_required)
old = """    tokens = _issue_tokens(user)
    return success_response(
        data={"user": user.to_dict(), **tokens},
        message="Signed in successfully.",
    )


@auth_bp.post("/refresh")
@rate_limit()
def refresh():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)
    if not user:
        return error_response("User not found.", status=404, code="user_not_found")
    new_access = create_access_token(identity=str(user.id))
    return success_response(data={"access_token": new_access, "token_type": "Bearer"})


@auth_bp.post("/demo-sandbox")"""

new = """    tokens = _issue_tokens(user)
    return success_response(
        data={"user": user.to_dict(), **tokens},
        message="Signed in successfully.",
    )


@auth_bp.post("/demo-sandbox")"""

if old in content:
    content = content.replace(old, new)
    with open(r"C:\Users\admin\Desktop\Task-Manager-REST-API\Task-Manager-REST-API\backend\app\routes\auth_routes.py", "w") as f:
        f.write(content)
    print("SUCCESS: Removed duplicate /refresh route")
else:
    print("FAILED: Could not find the old text")
    lines = content.split('\n')
    for i in range(145, min(170, len(lines))):
        print(f"Line {i+1}: {repr(lines[i])}")