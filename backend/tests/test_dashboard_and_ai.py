from datetime import datetime, timedelta, timezone


def test_dashboard_stats_and_analytics_reflect_database(client, auth_headers):
    past_due = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
    client.post(
        "/api/tasks",
        headers=auth_headers,
        json={"title": "Overdue Task", "priority": "High", "status": "To Do", "due_date": past_due},
    )
    client.post(
        "/api/tasks",
        headers=auth_headers,
        json={"title": "Done Task", "priority": "Medium", "status": "Completed"},
    )

    stats_res = client.get("/api/dashboard/stats", headers=auth_headers)
    assert stats_res.status_code == 200
    stats = stats_res.get_json()["data"]
    assert stats["total_tasks"] == 2
    assert stats["completed_tasks"] == 1
    assert stats["overdue_tasks"] == 1
    assert stats["completion_percentage"] == 50.0

    analytics_res = client.get("/api/analytics", headers=auth_headers)
    assert analytics_res.status_code == 200
    analytics = analytics_res.get_json()["data"]
    assert len(analytics["weekly_completion"]) == 7
    assert len(analytics["priority_distribution"]) == 4


def test_demo_sandbox_and_ai_demo_mode(client):
    sandbox_res = client.post("/api/auth/demo-sandbox")
    assert sandbox_res.status_code == 201
    token = sandbox_res.get_json()["data"]["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    tasks_res = client.get("/api/tasks", headers=headers)
    assert tasks_res.status_code == 200
    assert len(tasks_res.get_json()["data"]["tasks"]) >= 6

    ai_status = client.get("/api/ai/status", headers=headers)
    assert ai_status.status_code == 200
    assert ai_status.get_json()["data"]["mode"] == "demo"

    plan_res = client.post(
        "/api/ai/generate-tasks",
        headers=headers,
        json={"prompt": "Prepare for my semester examinations within 15 days."},
    )
    assert plan_res.status_code == 200
    assert len(plan_res.get_json()["data"]["tasks"]) >= 4


def test_openapi_spec_available(client):
    res = client.get("/api/openapi.json")
    assert res.status_code == 200
    spec = res.get_json()
    assert spec["info"]["title"] == "TASK MANAGER REST API"
    assert "/api/tasks" in spec["paths"]
