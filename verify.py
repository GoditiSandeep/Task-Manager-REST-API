import urllib.request
import json

print("=" * 60)
print("TASK MANAGER REST API - FINAL VERIFICATION")
print("=" * 60)

# Check backend
try:
    r = urllib.request.urlopen('http://127.0.0.1:5000/api/health', timeout=5)
    data = json.loads(r.read().decode())
    print(f"✅ BACKEND RUNNING: Status {r.status}")
    print(f"   Database: {data['data']['database']}")
    print(f"   Timezone: {data['data']['timezone']}")
    BACKEND_RUNNING = True
except Exception as e:
    print(f"❌ BACKEND NOT RESPONDING: {e}")
    BACKEND_RUNNING = False

# Check frontend
try:
    r = urllib.request.urlopen('http://127.0.0.1:5173/', timeout=5)
    print(f"✅ FRONTEND RUNNING: Status {r.status}")
    FRONTEND_RUNNING = True
except Exception as e:
    print(f"❌ FRONTEND NOT RESPONDING: {e}")
    FRONTEND_RUNNING = False

print("=" * 60)
if BACKEND_RUNNING and FRONTEND_RUNNING:
    print("Both servers are running!")
else:
    print("One or both servers are NOT running!")
print("=" * 60)