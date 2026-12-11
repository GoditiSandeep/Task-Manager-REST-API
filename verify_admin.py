import urllib.request
import json

BASE = "http://127.0.0.1:5000"

print("=" * 60)
print("ADMIN AUTHENTICATION VERIFICATION")
print("=" * 60)

# Check admin stats endpoint
try:
    r = urllib.request.urlopen(BASE + "/api/admin/stats", timeout=5)
    data = json.loads(r.read().decode())
    print(f"✅ Admin stats endpoint: Status {r.status}")
    print(f"   Data: {json.dumps(data, indent=2)[:500]}")
except Exception as e:
    print(f"❌ Admin stats endpoint failed: {e}")

print()

# Try to register and login as admin
try:
    # Register admin
    reg_data = {"name": "Admin", "username": "adminfinal", "email": "adminfinal@example.com", "password": "AdminPass123!"}
    req = urllib.request.Request(BASE + "/api/auth/register", data=json.dumps(reg_data).encode(), headers={"Content-Type": "application/json"})
    r = urllib.request.urlopen(req, timeout=5)
    reg = json.loads(r.read().decode())
    print(f"✅ Admin register: Status {r.status}, Token: {reg['data']['access_token'][:20]}...")
    
    token = reg["data"]["access_token"]
    auth_h = {"Authorization": f"Bearer {token}"}
    
    # Try admin stats
    req2 = urllib.request.Request(BASE + "/api/admin/stats", headers=auth_h)
    r2 = urllib.request.urlopen(req2, timeout=5)
    data2 = json.loads(r2.read().decode())
    print(f"✅ Admin stats access: Status {r2.status}")
    print(f"   Total users: {data2['data']['total_users']}")
    print(f"   Total tasks: {data2['data']['total_tasks']}")
    
except Exception as e:
    print(f"❌ Admin authentication failed: {e}")

print()
print("=" * 60)
print("ADMIN AUTHENTICATION VERIFICATION COMPLETE")
print("=" * 60)