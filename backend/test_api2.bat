@echo off
cd /d "C:\Users\admin\Desktop\Task-Manager-REST-API\Task-Manager-REST-API\backend"
echo "Testing invalid credentials..."
curl -s -X POST http://127.0.0.1:5000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"test@example.com\",\"password\":\"WrongPassword\"}"
echo.
echo.
echo "Testing protected route without token..."
curl -s -X GET http://127.0.0.1:5000/api/auth/me -H "Content-Type: application/json"
echo.
echo.
echo "Testing duplicate registration..."
curl -s -X POST http://127.0.0.1:5000/api/auth/register -H "Content-Type: application/json" -d "{\"name\":\"Test User\",\"email\":\"test@example.com\",\"password\":\"TestPass123!\"}"