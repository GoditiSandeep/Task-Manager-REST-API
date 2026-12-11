@echo off
cd /d "C:\Users\admin\Desktop\Task-Manager-REST-API\Task-Manager-REST-API\backend"
call .venv\Scripts\activate
set FLASK_ENV=development
set FLASK_APP=run.py
python run.py