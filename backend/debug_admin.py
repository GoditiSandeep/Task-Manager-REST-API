import sys
sys.path.insert(0, '.')

from app import create_app
from app.extensions import db
from app.models import User

app = create_app('testing')
with app.app_context():
    # Check admin user
    admins = User.query.filter(User.email.like('%admin%')).all()
    print(f'Admins in DB: {len(admins)}')
    for a in admins:
        print(f'  Email: {a.email}, Username: {a.username}, Role: {a.role}')
        print(f'  Password hash starts with: {a.password_hash[:10]}...')
    
    all_users = User.query.all()
    print(f'Total users: {len(all_users)}')
    for u in all_users:
        print(f'  - {u.email} (role: {u.role}, username: {u.username})')