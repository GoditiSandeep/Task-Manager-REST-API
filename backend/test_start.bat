@echo off
cd /d "C:\Users\admin\Desktop\Task-Manager-REST-API\Task-Manager-REST-API\backend"
call .venv\Scripts\activate
python -c "from app import create_app; app = create_app('development'); print('Flask app created successfully'); print('Auth routes:'); [print(' ', str(r)) for r in app.url_map.iter_rules() if 'auth' in str(r) or 'login' in str(r) or 'register' in str(r) or 'demo' in str(r)]"