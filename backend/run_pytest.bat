@echo off
cd "C:\Users\admin\Desktop\Task-Manager-REST-API\Task-Manager-REST-API\backend"
call .venv\Scripts\activate
python -m pytest tests/test_auth.py -v %*