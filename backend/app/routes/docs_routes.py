from flask import Blueprint, Response, jsonify

docs_bp = Blueprint("docs", __name__)


def build_openapi_spec() -> dict:
    return {
        "openapi": "3.0.3",
        "info": {
            "title": "TASK MANAGER REST API",
            "version": "1.0.0",
            "description": (
                "Advanced Full-Stack AI-Powered Task Management Platform built with Flask, SQLAlchemy, "
                "JWT authentication, IST timezone scheduling, and analytics."
            ),
        },
        "servers": [{"url": "/", "description": "Current API Server"}],
        "components": {
            "securitySchemes": {
                "BearerAuth": {
                    "type": "http",
                    "scheme": "bearer",
                    "bearerFormat": "JWT",
                }
            }
        },
        "security": [{"BearerAuth": []}],
        "paths": {
            "/api/health": {
                "get": {"tags": ["System"], "summary": "Health check", "security": [], "responses": {"200": {"description": "Healthy"}}}
            },
            "/api/auth/register": {
                "post": {
                    "tags": ["Authentication"],
                    "summary": "Register a new user",
                    "security": [],
                    "responses": {"201": {"description": "User registered"}, "409": {"description": "Email exists"}},
                }
            },
            "/api/auth/login": {
                "post": {
                    "tags": ["Authentication"],
                    "summary": "Authenticate user and issue JWT tokens",
                    "security": [],
                    "responses": {"200": {"description": "Authenticated"}, "401": {"description": "Invalid credentials"}},
                }
            },
            "/api/auth/demo-sandbox": {
                "post": {
                    "tags": ["Authentication"],
                    "summary": "Create an ephemeral seeded demo workspace",
                    "security": [],
                    "responses": {"201": {"description": "Demo sandbox created"}},
                }
            },
            "/api/auth/refresh": {
                "post": {"tags": ["Authentication"], "summary": "Refresh access token", "responses": {"200": {"description": "New access token"}}}
            },
            "/api/auth/logout": {
                "post": {"tags": ["Authentication"], "summary": "Revoke current JWT token", "responses": {"200": {"description": "Logged out"}}}
            },
            "/api/auth/me": {
                "get": {"tags": ["Authentication"], "summary": "Get authenticated user", "responses": {"200": {"description": "User profile"}}}
            },
            "/api/tasks": {
                "get": {"tags": ["Tasks"], "summary": "List, search, filter, sort, and paginate tasks", "responses": {"200": {"description": "Paginated tasks"}}},
                "post": {"tags": ["Tasks"], "summary": "Create a new task", "responses": {"201": {"description": "Task created"}}},
            },
            "/api/tasks/{id}": {
                "get": {"tags": ["Tasks"], "summary": "Get task by ID", "responses": {"200": {"description": "Task detail"}, "404": {"description": "Not found"}}},
                "put": {"tags": ["Tasks"], "summary": "Replace task", "responses": {"200": {"description": "Task updated"}}},
                "patch": {"tags": ["Tasks"], "summary": "Partially update task", "responses": {"200": {"description": "Task updated"}}},
                "delete": {"tags": ["Tasks"], "summary": "Delete task", "responses": {"200": {"description": "Task deleted"}}},
            },
            "/api/tasks/{id}/duplicate": {
                "post": {"tags": ["Tasks"], "summary": "Duplicate task", "responses": {"201": {"description": "Duplicated"}}}
            },
            "/api/tasks/{id}/archive": {
                "patch": {"tags": ["Tasks"], "summary": "Archive task", "responses": {"200": {"description": "Archived"}}}
            },
            "/api/tasks/{id}/restore": {
                "patch": {"tags": ["Tasks"], "summary": "Restore archived task", "responses": {"200": {"description": "Restored"}}}
            },
            "/api/tasks/bulk-update": {
                "post": {"tags": ["Tasks"], "summary": "Bulk update tasks", "responses": {"200": {"description": "Tasks updated"}}}
            },
            "/api/dashboard/stats": {
                "get": {"tags": ["Dashboard & Analytics"], "summary": "Get dashboard KPI stats", "responses": {"200": {"description": "Stats payload"}}}
            },
            "/api/analytics": {
                "get": {"tags": ["Dashboard & Analytics"], "summary": "Get chart series and priority suggestions", "responses": {"200": {"description": "Analytics payload"}}}
            },
            "/api/categories": {
                "get": {"tags": ["Categories & Projects"], "summary": "List categories", "responses": {"200": {"description": "Categories"}}},
                "post": {"tags": ["Categories & Projects"], "summary": "Create category", "responses": {"201": {"description": "Created"}}},
            },
            "/api/notifications": {
                "get": {"tags": ["Notifications & Activity"], "summary": "List notifications", "responses": {"200": {"description": "Notifications"}}}
            },
            "/api/notifications/{id}/read": {
                "patch": {"tags": ["Notifications & Activity"], "summary": "Mark notification as read", "responses": {"200": {"description": "Updated"}}}
            },
            "/api/activity": {
                "get": {"tags": ["Notifications & Activity"], "summary": "List recent activity logs", "responses": {"200": {"description": "Activities"}}}
            },
            "/api/profile": {
                "get": {"tags": ["Profile"], "summary": "Get user profile", "responses": {"200": {"description": "Profile"}}},
                "patch": {"tags": ["Profile"], "summary": "Update user profile", "responses": {"200": {"description": "Updated"}}},
            },
            "/api/ai/status": {
                "get": {"tags": ["AI Assistant"], "summary": "Check AI provider status", "responses": {"200": {"description": "AI configuration state"}}}
            },
            "/api/ai/generate-tasks": {
                "post": {"tags": ["AI Assistant"], "summary": "Generate tasks from natural-language goal", "responses": {"200": {"description": "Generated task plan"}}}
            },
            "/api/ai/breakdown": {
                "post": {"tags": ["AI Assistant"], "summary": "Break down a task into subtasks", "responses": {"200": {"description": "Subtasks list"}}}
            },
            "/api/ai/recommendations": {
                "get": {"tags": ["AI Assistant"], "summary": "Get personalized productivity recommendations", "responses": {"200": {"description": "Recommendations"}}}
            },
        },
    }


@docs_bp.get("/openapi.json")
def openapi_json():
    return jsonify(build_openapi_spec())


@docs_bp.get("/docs")
def swagger_ui():
    html = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>TASK MANAGER REST API — Swagger Docs</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    window.ui = SwaggerUIBundle({ url: '/api/openapi.json', dom_id: '#swagger-ui' });
  </script>
</body>
</html>"""
    return Response(html, mimetype="text/html")
