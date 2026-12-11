from app import create_app
from app.extensions import db
from app.models import User

app = create_app('development')
with app.app_context():
    count = User.query.count()
    print(f"Total users: {count}")
    admins = User.query.filter_by(role="SUPER_ADMIN").all()
    print(f"SUPER_ADMIN users: {len(admins)}")
    for a in admins:
        print(f"  Email: {a.email}, Username: {a.username}")
        print(f"  Password hash starts with: {a.password_hash[:10]}...")
        print(f"  is_admin_otp_verified: {a.is_admin_otp_verified}")
        print(f"  otp_token: {a.otp_token}")
        print(f"  otp_expiry: {a.otp_expiry}")