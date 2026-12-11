import click
from flask import Flask
from config import get_config
from app.extensions import cors, db, jwt, migrate
from app.models import TokenBlocklist, User
from app.routes import admin_bp, ai_bp, auth_bp, docs_bp, meta_bp, profile_bp, tasks_bp
from app.services.seed_service import seed_sample_workspace
from app.utils.responses import error_response


def create_app(config_name: str | None = None) -> Flask:
    app = Flask(__name__)
    app.config.from_object(get_config(config_name))

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
    )

    _register_jwt_handlers()
    _register_error_handlers(app)
    _register_blueprints(app)
    _register_cli(app)

    if app.config.get("TESTING"):
        with app.app_context():
            db.create_all()

    return app


def _register_jwt_handlers() -> None:
    @jwt.token_in_blocklist_loader
    def check_if_token_revoked(_jwt_header, jwt_payload) -> bool:
        jti = jwt_payload.get("jti")
        return db.session.query(TokenBlocklist.id).filter_by(jti=jti).first() is not None

    @jwt.expired_token_loader
    def expired_token_callback(_jwt_header, _jwt_payload):
        return error_response("Token has expired. Please refresh or log in again.", status=401, code="token_expired")

    @jwt.invalid_token_loader
    def invalid_token_callback(reason):
        return error_response(f"Invalid authentication token: {reason}", status=401, code="invalid_token")

    @jwt.unauthorized_loader
    def missing_token_callback(_reason):
        return error_response("Authentication token is required.", status=401, code="authorization_required")

    @jwt.revoked_token_loader
    def revoked_token_callback(_jwt_header, _jwt_payload):
        return error_response("Token has been revoked. Please log in again.", status=401, code="token_revoked")


def _register_error_handlers(app: Flask) -> None:
    @app.errorhandler(404)
    def not_found(_err):
        return error_response("Resource not found.", status=404, code="not_found")

    @app.errorhandler(405)
    def method_not_allowed(_err):
        return error_response("HTTP method not allowed.", status=405, code="method_not_allowed")

    @app.errorhandler(500)
    def internal_error(_err):
        db.session.rollback()
        return error_response("An unexpected internal server error occurred.", status=500, code="internal_server_error")


def _register_blueprints(app: Flask) -> None:
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(profile_bp, url_prefix="/api/profile")
    app.register_blueprint(tasks_bp, url_prefix="/api/tasks")
    app.register_blueprint(admin_bp, url_prefix="/api/admin")
    app.register_blueprint(meta_bp, url_prefix="/api")
    app.register_blueprint(ai_bp, url_prefix="/api/ai")
    app.register_blueprint(docs_bp, url_prefix="/api")


def _register_cli(app: Flask) -> None:
    @app.cli.command("init-db")
    def init_db_command():
        """Create database tables."""
        db.create_all()
        click.echo("Database tables initialized.")

    @app.cli.command("seed-admin")
    def seed_admin_command():
        """Create the SUPER_ADMIN account from environment variables (idempotent)."""
        from config import get_config

        config = get_config()
        admin_email = config.ADMIN_EMAIL
        admin_username = config.ADMIN_USERNAME
        admin_password = config.ADMIN_PASSWORD

        if not admin_password:
            click.echo("ERROR: ADMIN_PASSWORD environment variable is not set.")
            click.echo("Set ADMIN_PASSWORD in backend/.env before running seed-admin.")
            return

        db.create_all()

        existing = User.query.filter_by(email=admin_email.lower()).first()
        if existing:
            if existing.role != "SUPER_ADMIN":
                existing.role = "SUPER_ADMIN"
                existing.username = admin_username
                db.session.commit()
                click.echo(f"Updated existing user {admin_email} to SUPER_ADMIN role.")
            else:
                click.echo(f"Admin user {admin_email} already exists with SUPER_ADMIN role.")
            return

        if User.query.filter_by(username=admin_username).first():
            click.echo(f"ERROR: Username '{admin_username}' is already taken by another user.")
            return

        admin_user = User(
            name="Godithi Kiran Sri Sai Sandeep",
            username=admin_username,
            email=admin_email.lower(),
            phone="8247336510",
            role="SUPER_ADMIN",
            timezone="Asia/Kolkata",
            preferred_language="en",
            is_demo=False,
        )
        admin_user.set_password(admin_password)
        db.session.add(admin_user)
        db.session.commit()
        click.echo(f"Created SUPER_ADMIN account: {admin_email} (username: {admin_username})")

    @app.cli.command("seed-demo")
    @click.option("--email", required=True, help="Demo user email address.")
    @click.option("--password", required=True, help="Demo user password.")
    @click.option("--name", default="Demo User", help="Demo user display name.")
    def seed_demo_command(email: str, password: str, name: str):
        """Create a local demo user with realistic sample tasks and categories."""
        db.create_all()
        clean_email = email.strip().lower()
        existing = User.query.filter_by(email=clean_email).first()
        if existing:
            click.echo(f"User {clean_email} already exists.")
            return
        user = User(name=name, email=clean_email, timezone="Asia/Kolkata", is_demo=True)
        user.set_password(password)
        db.session.add(user)
        db.session.flush()
        seed_sample_workspace(user.id)
        click.echo(f"Seeded workspace for {clean_email}.")
