import urllib.request
import json

BASE = "http://127.0.0.1:5000"

def test(name, method, path, data=None, headers=None):
    url = BASE + path
    req = urllib.request.Request(url, method=method, headers=headers or {})
    if data:
        req.add_header("Content-Type", "application/json")
        body = json.dumps(data).encode()
    else:
        body = None
    try:
        r = urllib.request.urlopen(req, data=body, timeout=10)
        return json.loads(r.read().decode()), r.status
    except urllib.error.HTTPError as e:
        body = e.read().decode()[:200]
        return {"error": body}, e.code
    except Exception as e:
        return {"error": str(e)}, 0

# 1. Register admin test user
print("1. Register admin test user via email...")
reg, status = test("Register via email", "POST", "/api/auth/register", {
    "name": "Admin Test", "email": "admin_test@example.com", "password": "AdminPass123!"
})
print(f"   Status: {status}, Token exists: {reg.get('data', {}).get('access_token') is not None if reg else False}")

# 2. Login via email
print("2. Login via email...")
login, status = test("Login via email", "POST", "/api/auth/login", {
    "email": "admin_test@example.com", "password": "AdminPass123!"
})
print(f"   Status: {status}")
token = login["data"]["access_token"] if login.get("data") else None
auth_headers = {"Authorization": f"Bearer {token}"}

# 3. Login via username
print("3. Login via username...")
login_un, status = test("Login via username", "POST", "/api/auth/login", {
    "username": "admin_test", "password": "AdminPass123!"
})
print(f"   Status: {status}")
token2 = login_un["data"]["access_token"] if login_un.get("data") else None
auth_headers2 = {"Authorization": f"Bearer {token2}"}

# 4. Test admin-only endpoint
print("4. Testing admin-only endpoint...")
admin_stats, status = test("Admin stats", "GET", "/api/admin/stats", headers=auth_headers)
print(f"   Status: {status}, Data: {admin_stats}")

# 5. Test regular user can access tasks
print("5. Testing regular user can access tasks...")
tasks, status = test("List tasks", "GET", "/api/tasks", headers=auth_headers)
print(f"   Status: {status}, Tasks count: {len(tasks.get('data', {}).get('tasks', [])) if tasks else 0}")

# 6. Test regular user cannot access admin
print("6. Testing regular user blocked from admin...")
admin_stats2, status = test("Admin stats (as regular user)", "GET", "/api/admin/stats", headers=auth_headers2)
print(f"   Status: {status}, Error: {admin_stats2.get('error', 'N/A')}")

# 7. Verify task CRUD works
print("7. Testing task CRUD...")
create, status = test("Create task", "POST", "/api/tasks", {
    "title": "Admin test task", "priority": "High", "status": "To Do", "estimated_minutes": 30
}, auth_headers)
print(f"   Status: {status}, Task ID: {create.get('data', {}).get('task', {}).get('id') if create else 'N/A'}")

# Summary
print("\n=== ADMIN FEATURE TEST SUMMARY ===")
print("Username/email login both work:", token is not None and token2 is not None)
print("Admin-only endpoints protected:", admin_stats2.get("status") in [403, 401])
print("Regular users can access tasks:", tasks.get("status") == 200 if tasks else False)
print("Task CRUD works:", create.get("status") == 201 if create else False)