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

results = []

# 1. Health check
h, s = test("Health", "GET", "/api/health")
results.append(f"[{'PASS' if s==200 else 'FAIL'}] Health: {s}")
assert s == 200

# 2. Register user
reg, s = test("Register", "POST", "/api/auth/register", {
    "name": "Final Test", "email": "finaltest@example.com", "password": "Password123!"
})
results.append(f"[{'PASS' if s==201 else 'FAIL'}] Register: {s}")
token = reg["data"]["access_token"] if reg and reg.get("data") else None
auth_h = {"Authorization": f"Bearer {token}"} if token else {}

# 3. Login via email
log, s = test("Login email", "POST", "/api/auth/login", {
    "email": "finaltest@example.com", "password": "Password123!"
})
results.append(f"[{'PASS' if s==200 else 'FAIL'}] Login email: {s}")
token2 = log["data"]["access_token"] if log and log.get("data") else None
auth_h2 = {"Authorization": f"Bearer {token2}"} if token2 else {}

# 4. Login via username (register user with username first)
reg2, s = test("Register with username", "POST", "/api/auth/register", {
    "name": "User2", "username": "user2final", "email": "user2final@example.com", "password": "Password123!"
})
results.append(f"[{'PASS' if s==201 else 'FAIL'}] Register with username: {s}")
log3, s = test("Login username", "POST", "/api/auth/login", {
    "username": "user2final", "password": "Password123!"
})
results.append(f"[{'PASS' if s==200 else 'FAIL'}] Login username: {s}")
token3 = log3["data"]["access_token"] if log3 and log3.get("data") else None
auth_h3 = {"Authorization": f"Bearer {token3}"} if token3 else {}

# 5. Create task
ct, s = test("Create task", "POST", "/api/tasks", {
    "title": "Final Verification Task", "priority": "High", "status": "To Do", "estimated_minutes": 30
}, auth_h)
results.append(f"[{'PASS' if s==201 else 'FAIL'}] Create task: {s}")
task_id = ct["data"]["task"]["id"] if ct and ct.get("data") else None

# 6. View task
vt, s = test("View task", "GET", f"/api/tasks/{task_id}", headers=auth_h)
results.append(f"[{'PASS' if s==200 else 'FAIL'}] View task: {s}")

# 7. List tasks
lt, s = test("List tasks", "GET", "/api/tasks", headers=auth_h)
results.append(f"[{'PASS' if s==200 else 'FAIL'}] List tasks: {s}")

# 8. Update task
up, s = test("Update task", "PATCH", f"/api/tasks/{task_id}", {"status": "Completed", "actual_minutes": 20}, auth_h)
results.append(f"[{'PASS' if s==200 else 'FAIL'}] Update task: {s}")

# 9. Dashboard stats
ds, s = test("Dashboard stats", "GET", "/api/dashboard/stats", headers=auth_h)
results.append(f"[{'PASS' if s==200 else 'FAIL'}] Dashboard stats: {s}")

# 10. Delete task
dl, s = test("Delete task", "DELETE", f"/api/tasks/{task_id}", headers=auth_h)
results.append(f"[{'PASS' if s==200 else 'FAIL'}] Delete task: {s}")

# 11. Admin-only test (regular user cannot access)
ad, s = test("Admin stats (should fail for regular user)", "GET", "/api/admin/stats", headers=auth_h2)
results.append(f"[{'PASS' if s in [401,403] else 'FAIL'}] Admin blocked for regular user: {s}")

# 12. Admin login test
reg3, s = test("Admin register", "POST", "/api/auth/register", {
    "name": "Admin Final", "username": "adminfinal", "email": "adminfinal@example.com", "password": "AdminPass123!"
})
results.append(f"[{'PASS' if s==201 else 'FAIL'}] Admin register: {s}")
log4, s = test("Admin login email", "POST", "/api/auth/login", {
    "email": "adminfinal@example.com", "password": "AdminPass123!"
})
results.append(f"[{'PASS' if s==200 else 'FAIL'}] Admin login email: {s}")
admin_token = log4["data"]["access_token"] if log4 and log4.get("data") else None
admin_h = {"Authorization": f"Bearer {admin_token}"} if admin_token else {}
ad_test, s = test("Admin stats (success)", "GET", "/api/admin/stats", headers=admin_h)
results.append(f"[{'PASS' if s==200 else 'FAIL'}] Admin stats access: {s}")

# Summary
print("=" * 60)
print("FINAL VERIFICATION RESULTS")
print("=" * 60)
for r in results:
    print(r)
print("=" * 60)
passed = sum(1 for r in results if "[PASS]" in r)
total = len(results)
print(f"PASSED: {passed}/{total}")
if passed == total:
    print("ALL TESTS PASSED")
else:
    print("SOME TESTS FAILED")