@echo off
cd /d "C:\Users\admin\Desktop\Task-Manager-REST-API\Task-Manager-REST-API\backend"
echo "Testing protected route WITH valid token..."
curl -s -X GET http://127.0.0.1:5000/api/auth/me -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJmcmVzaCI6ZmFsc2UsImlhdCI6MTc5Njg5NzQzNiwianRpIjoiMmEyNmIxOTAtOGE4NC00ODJiLThmZWUtYmNhYTg3ZTIzNDM3IiwidHlwZSI6ImFjY2VzcyIsInN1YiI6IjE4IiwibmJmIjoxNzk2ODk3NDM2LCJjc3JmIjoiNmZlOTMxZjctMGEwOC00MmM5LWE0ODAtODY4MTk5ODBkNTBhIiwiZXhwIjoxNzk2OTA0NjM2fQ.CYiF07y__IwAtPo8clIwi8783ghNlHR6mIjm7Guac9E"
echo.
echo.
echo "Testing user data isolation - tasks endpoint without token..."
curl -s -X GET http://127.0.0.1:5000/api/tasks -H "Content-Type: application/json"