from werkzeug.security import check_password_hash, generate_password_hash
from app.extensions import db
from app.utils.timezone import utcnow
from app.utils.timezone import format_ist_iso, utcnow


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    username = db.Column(db.String(80), unique=True, nullable=True, index=True)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    phone = db.Column(db.String(20), nullable=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(40), nullable=False, default="user")
    is_admin_otp_verified = db.Column(db.Boolean, default=False)
    otp_token = db.Column(db.String(10), nullable=True)
    otp_expiry = db.Column(db.DateTime(timezone=True), nullable=True)
    timezone = db.Column(db.String(64), nullable=False, default="Asia/Kolkata")
    preferred_language = db.Column(db.String(10), nullable=False, default="en")
    daily_goal = db.Column(db.Integer, nullable=False, default=5)
    bio = db.Column(db.String(300), nullable=True)
    avatar_color = db.Column(db.String(20), nullable=False, default="#6366f1")
    is_demo = db.Column(db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    tasks = db.relationship("Task", back_populates="user", cascade="all, delete-orphan", lazy="dynamic")
    categories = db.relationship("Category", back_populates="user", cascade="all, delete-orphan", lazy="dynamic")
    tags = db.relationship("Tag", back_populates="user", cascade="all, delete-orphan", lazy="dynamic")
    projects = db.relationship("Project", back_populates="user", cascade="all, delete-orphan", lazy="dynamic")
    notifications = db.relationship("Notification", back_populates="user", cascade="all, delete-orphan", lazy="dynamic")
    activities = db.relationship("ActivityLog", back_populates="user", cascade="all, delete-orphan", lazy="dynamic")

    def set_password(self, raw_password: str) -> None:
        self.password_hash = generate_password_hash(raw_password)

    def check_password(self, raw_password: str) -> bool:
        return check_password_hash(self.password_hash, raw_password)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "username": self.username,
            "email": self.email,
            "phone": self.phone,
            "role": self.role,
            "timezone": self.timezone,
            "preferred_language": self.preferred_language,
            "daily_goal": self.daily_goal,
            "bio": self.bio,
            "avatar_color": self.avatar_color,
            "is_demo": self.is_demo,
            "created_at": format_ist_iso(self.created_at),
            "updated_at": format_ist_iso(self.updated_at),
        }


class TokenBlocklist(db.Model):
    __tablename__ = "token_blocklist"

    id = db.Column(db.Integer, primary_key=True)
    jti = db.Column(db.String(64), nullable=False, unique=True, index=True)
    token_type = db.Column(db.String(16), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
