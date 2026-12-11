from datetime import datetime, timedelta, timezone


def test_task_crud_lifecycle(client, auth_headers):
    due_future = (datetime.now(timezone.utc) + timedelta(days=2)).isoformat()
    create_res = client.post(
        "/api/tasks",
        headers=auth_headers,
        json={
            "title": "Finish DBMS Lab Record",
            "description": "Write ER diagrams and SQL outputs",
            "priority": "High",
            "status": "To Do",
            "due_date": due_future,
            "estimated_minutes": 90,
            "tags": ["DBMS", "College"],
            "subtasks": [{"title": "Draw ER diagram"}, {"title": "Export PDF"}],
        },
    )
    assert create_res.status_code == 201
    task = create_res.get_json()["data"]["task"]
    task_id = task["id"]
    assert task["title"] == "Finish DBMS Lab Record"
    assert len(task["subtasks"]) == 2
    assert len(task["tags"]) == 2

    get_res = client.get(f"/api/tasks/{task_id}", headers=auth_headers)
    assert get_res.status_code == 200

    patch_res = client.patch(
        f"/api/tasks/{task_id}",
        headers=auth_headers,
        json={"status": "Completed", "actual_minutes": 80},
    )
    assert patch_res.status_code == 200
    updated = patch_res.get_json()["data"]["task"]
    assert updated["status"] == "Completed"
    assert updated["progress"] == 100
    assert updated["completed_at"] is not None

    del_res = client.delete(f"/api/tasks/{task_id}", headers=auth_headers)
    assert del_res.status_code == 200
    assert client.get(f"/api/tasks/{task_id}", headers=auth_headers).status_code == 404


def test_task_filtering_and_search(client, auth_headers):
    client.post(
        "/api/tasks",
        headers=auth_headers,
        json={"title": "Prepare Python API", "priority": "Critical", "status": "In Progress"},
    )
    client.post(
        "/api/tasks",
        headers=auth_headers,
        json={"title": "Buy Groceries", "priority": "Low", "status": "To Do"},
    )

    filtered = client.get("/api/tasks?priority=Critical&search=Python", headers=auth_headers)
    assert filtered.status_code == 200
    tasks = filtered.get_json()["data"]["tasks"]
    assert len(tasks) == 1
    assert tasks[0]["title"] == "Prepare Python API"


def test_invalid_task_data_returns_422(client, auth_headers):
    res = client.post(
        "/api/tasks",
        headers=auth_headers,
        json={"title": "", "priority": "InvalidPriority"},
    )
    assert res.status_code == 422


def test_user_specific_task_isolation(client, auth_headers):
    created = client.post(
        "/api/tasks",
        headers=auth_headers,
        json={"title": "Priya Private Task", "priority": "High"},
    )
    task_id = created.get_json()["data"]["task"]["id"]

    other_reg = client.post(
        "/api/auth/register",
        json={"name": "Other User", "email": "other@example.com", "password": "Password123!"},
    )
    other_headers = {"Authorization": f"Bearer {other_reg.get_json()['data']['access_token']}"}

    assert client.get(f"/api/tasks/{task_id}", headers=other_headers).status_code == 404
    assert client.patch(f"/api/tasks/{task_id}", headers=other_headers, json={"title": "Hacked"}).status_code == 404
    assert client.delete(f"/api/tasks/{task_id}", headers=other_headers).status_code == 404
    assert len(client.get("/api/tasks", headers=other_headers).get_json()["data"]["tasks"]) == 0
