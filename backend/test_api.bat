@echo off
cd /d "C:\Users\admin\Desktop\Task-Manager-REST-API\Task-Manager-REST-API\backend"
echo Testing registration...
curl -s -X POST http://127.0.0.1:5000/api/auth/register -H "Content-Type: application/json" -d "{\"name\":\"Test User\",\"email\":\"test@example.com\",\"password\":\"TestPass123!\"}"
echo.
echo.
echo Testing login...
curl -s -X POST http://127.0.0.1:5000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"test@example.com\",\"password\":\"TestPass123!\"}"
echo.
echo.
echo Testing demo sandbox...
curl -s -X POST http://127.0.0.1:5000/api/auth/demo-sandbox -H "Content-Type: application/json" -d "{}"