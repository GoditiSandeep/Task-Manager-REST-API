from datetime import timedelta
from app.extensions import db
from app.models import ActivityLog, Category, Notification, Project, Subtask, Tag, Task
from app.utils.timezone import now_ist, to_aware_utc, utcnow

DEFAULT_CATEGORIES = [
    {"name": "Exam Preparation", "color": "#6366f1", "icon": "graduation-cap"},
    {"name": "Assignments", "color": "#0ea5e9", "icon": "book-open"},
    {"name": "Work & Projects", "color": "#10b981", "icon": "briefcase"},
    {"name": "Personal & Wellness", "color": "#f59e0b", "icon": "heart"},
    {"name": "Skill Upskilling", "color": "#ec4899", "icon": "sparkles"},
]


def ensure_default_categories(user_id: int) -> list[Category]:
    """Create starter categories for a newly registered user if none exist."""
    existing = Category.query.filter_by(user_id=user_id).all()
    if existing:
        return existing

    created = []
    for item in DEFAULT_CATEGORIES:
        cat = Category(
            user_id=user_id,
            name=item["name"],
            color=item["color"],
            icon=item["icon"],
            is_default=True,
        )
        db.session.add(cat)
        created.append(cat)
    db.session.flush()
    return created


def seed_sample_workspace(user_id: int) -> None:
    """Populate realistic sample tasks, subtasks, projects, and notifications for sandbox/demo use."""
    categories = ensure_default_categories(user_id)
    cat_by_name = {c.name: c for c in categories}

    project_sem = Project(
        user_id=user_id,
        name="Semester 6 Capstone & Exams",
        description="Core academic deliverables, DBMS project, and viva preparation.",
        color="#6366f1",
        status="active",
    )
    project_career = Project(
        user_id=user_id,
        name="Full-Stack Placement Sprint",
        description="Portfolio polish, DSA revision, and mock interviews.",
        color="#10b981",
        status="active",
    )
    db.session.add_all([project_sem, project_career])
    db.session.flush()

    tag_names = ["DBMS", "React", "Placement", "Daily Habit", "Urgent"]
    tags = {}
    for idx, tname in enumerate(tag_names):
        palette = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444"]
        tag = Tag(user_id=user_id, name=tname, color=palette[idx % len(palette)])
        db.session.add(tag)
        tags[tname] = tag
    db.session.flush()

    now = now_ist()
    sample_tasks = [
        {
            "title": "Revise Database Normalization & SQL Joins",
            "description": "Cover 1NF through BCNF and practice complex window function queries for upcoming semester exams.",
            "category": "Exam Preparation",
            "project": project_sem,
            "priority": "Critical",
            "status": "In Progress",
            "due_offset_days": 1,
            "estimated_minutes": 90,
            "actual_minutes": 45,
            "tags": ["DBMS", "Urgent"],
            "subtasks": [
                ("Review BCNF decomposition rules", True),
                ("Solve 10 LeetCode SQL Medium problems", True),
                ("Summarize indexing & B+ tree notes", False),
            ],
        },
        {
            "title": "Submit Cloud Computing Lab Assignment #4",
            "description": "Export Docker architecture diagram and upload PDF report to university portal before 11:59 PM IST.",
            "category": "Assignments",
            "project": project_sem,
            "priority": "High",
            "status": "To Do",
            "due_offset_days": 2,
            "estimated_minutes": 60,
            "actual_minutes": 0,
            "tags": ["Urgent"],
            "subtasks": [
                ("Verify container health check screenshots", False),
                ("Format bibliography & submit PDF", False),
            ],
        },
        {
            "title": "Build REST API Authentication & JWT Tests",
            "description": "Write comprehensive Pytest coverage for registration, login, refresh rotation, and user isolation.",
            "category": "Work & Projects",
            "project": project_career,
            "priority": "High",
            "status": "Completed",
            "due_offset_days": -1,
            "completed_offset_days": -1,
            "estimated_minutes": 120,
            "actual_minutes": 110,
            "tags": ["Placement"],
            "subtasks": [
                ("Test token blocklist on logout", True),
                ("Verify 401/404 ownership guards", True),
            ],
        },
        {
            "title": "Morning DSA Practice (2 Graph Problems)",
            "description": "Daily recurring coding practice focused on BFS/DFS and shortest-path algorithms.",
            "category": "Skill Upskilling",
            "project": project_career,
            "priority": "Medium",
            "status": "To Do",
            "due_offset_days": 0,
            "estimated_minutes": 45,
            "actual_minutes": 0,
            "is_recurring": True,
            "recurrence_pattern": "daily",
            "tags": ["Placement", "Daily Habit"],
            "subtasks": [],
        },
        {
            "title": "Prepare Internship Resume & GitHub README",
            "description": "Update project metrics, add architecture diagram, and review bullet points with mentor.",
            "category": "Work & Projects",
            "project": project_career,
            "priority": "High",
            "status": "Completed",
            "due_offset_days": -2,
            "completed_offset_days": -2,
            "estimated_minutes": 75,
            "actual_minutes": 70,
            "tags": ["React", "Placement"],
            "subtasks": [],
        },
        {
            "title": "Review Operating Systems Deadlock Notes",
            "description": "Missed yesterday's slot — complete Banker's algorithm dry-run examples.",
            "category": "Exam Preparation",
            "project": project_sem,
            "priority": "High",
            "status": "To Do",
            "due_offset_days": -1,
            "estimated_minutes": 50,
            "actual_minutes": 0,
            "tags": ["Urgent"],
            "subtasks": [],
        },
        {
            "title": "Evening Walk & Screen Break (30 mins)",
            "description": "Maintain consistent energy during sprint weeks.",
            "category": "Personal & Wellness",
            "project": None,
            "priority": "Low",
            "status": "Completed",
            "due_offset_days": -3,
            "completed_offset_days": -3,
            "estimated_minutes": 30,
            "actual_minutes": 30,
            "is_recurring": True,
            "recurrence_pattern": "daily",
            "tags": ["Daily Habit"],
            "subtasks": [],
        },
        {
            "title": "Design Frontend Analytics Charts in Recharts",
            "description": "Ensure responsive tooltips and consistent IST date labels across dark and light modes.",
            "category": "Work & Projects",
            "project": project_career,
            "priority": "Medium",
            "status": "On Hold",
            "due_offset_days": 5,
            "estimated_minutes": 80,
            "actual_minutes": 20,
            "tags": ["React"],
            "subtasks": [],
        },
    ]

    for item in sample_tasks:
        due_dt = to_aware_utc(now + timedelta(days=item["due_offset_days"]))
        completed_dt = None
        if item["status"] == "Completed":
            completed_dt = to_aware_utc(now + timedelta(days=item.get("completed_offset_days", 0)))

        task = Task(
            user_id=user_id,
            category_id=cat_by_name[item["category"]].id,
            project_id=item["project"].id if item["project"] else None,
            title=item["title"],
            description=item["description"],
            priority=item["priority"],
            status=item["status"],
            start_date=to_aware_utc(now - timedelta(days=2)),
            due_date=due_dt,
            estimated_minutes=item["estimated_minutes"],
            actual_minutes=item["actual_minutes"],
            is_recurring=item.get("is_recurring", False),
            recurrence_pattern=item.get("recurrence_pattern", "none"),
            completed_at=completed_dt,
        )
        for tname in item["tags"]:
            task.tags.append(tags[tname])
        for pos, (st_title, st_done) in enumerate(item["subtasks"]):
            task.subtasks.append(Subtask(title=st_title, is_completed=st_done, position=pos))
        task.recalculate_progress()
        db.session.add(task)

    db.session.flush()

    db.session.add_all(
        [
            Notification(
                user_id=user_id,
                type="overdue",
                title="Overdue Task Reminder",
                message="Review Operating Systems Deadlock Notes was due yesterday. Reschedule or prioritize today.",
                is_read=False,
            ),
            Notification(
                user_id=user_id,
                type="deadline",
                title="Upcoming Deadline (Tomorrow)",
                message="Revise Database Normalization & SQL Joins is due tomorrow.",
                is_read=False,
            ),
            Notification(
                user_id=user_id,
                type="welcome",
                title="Welcome to TASK MANAGER REST API",
                message="Your IST workspace is ready with sample tasks, categories, and analytics.",
                is_read=False,
            ),
        ]
    )

    db.session.add(
        ActivityLog(
            user_id=user_id,
            action="workspace_seeded",
            entity_type="workspace",
            details="Initialized workspace with sample tasks, projects, and IST schedule.",
        )
    )
    db.session.commit()
