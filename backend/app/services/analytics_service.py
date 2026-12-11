from collections import Counter, defaultdict
from datetime import timedelta
from app.models import ActivityLog, Category, PRIORITY_LEVELS, STATUS_LEVELS, Task
from app.utils.timezone import now_ist, to_ist


def compute_dashboard_stats(user_id: int, daily_goal: int = 5) -> dict:
    tasks = Task.query.filter_by(user_id=user_id, is_archived=False).all()
    total = len(tasks)
    completed = sum(1 for t in tasks if t.status == "Completed")
    in_progress = sum(1 for t in tasks if t.status == "In Progress")
    on_hold = sum(1 for t in tasks if t.status == "On Hold")
    todo = sum(1 for t in tasks if t.status == "To Do")
    pending = total - completed
    overdue = sum(1 for t in tasks if t.is_overdue)

    now = now_ist()
    today_date = now.date()
    week_start = today_date - timedelta(days=6)
    month_start = today_date - timedelta(days=29)

    completed_today = 0
    completed_this_week = 0
    completed_this_month = 0
    upcoming_deadlines = []

    for task in tasks:
        if task.status == "Completed" and task.completed_at:
            comp_ist = to_ist(task.completed_at)
            if comp_ist:
                comp_date = comp_ist.date()
                if comp_date == today_date:
                    completed_today += 1
                if comp_date >= week_start:
                    completed_this_week += 1
                if comp_date >= month_start:
                    completed_this_month += 1

        if task.status != "Completed" and task.due_date:
            due_ist = to_ist(task.due_date)
            if due_ist and today_date <= due_ist.date() <= today_date + timedelta(days=7):
                upcoming_deadlines.append(task.to_dict(include_details=False))

    upcoming_deadlines.sort(key=lambda item: item["due_date"] or "")
    completion_pct = round((completed / total) * 100, 1) if total > 0 else 0.0

    # Weighted productivity score (0 - 100) combining completion ratio, daily goal progress, and low overdue ratio
    overdue_penalty = min(25, overdue * 5)
    goal_ratio = min(1.0, completed_today / max(1, daily_goal))
    productivity_score = max(0, min(100, round((completion_pct * 0.65) + (goal_ratio * 35) - overdue_penalty)))

    recent_activities = (
        ActivityLog.query.filter_by(user_id=user_id)
        .order_by(ActivityLog.created_at.desc())
        .limit(8)
        .all()
    )

    return {
        "total_tasks": total,
        "completed_tasks": completed,
        "pending_tasks": pending,
        "todo_tasks": todo,
        "in_progress_tasks": in_progress,
        "on_hold_tasks": on_hold,
        "overdue_tasks": overdue,
        "completion_percentage": completion_pct,
        "daily_completed": completed_today,
        "daily_goal": daily_goal,
        "weekly_completed": completed_this_week,
        "monthly_completed": completed_this_month,
        "productivity_score": productivity_score,
        "upcoming_deadlines": upcoming_deadlines[:6],
        "recent_activity": [a.to_dict() for a in recent_activities],
    }


def compute_analytics(user_id: int) -> dict:
    tasks = Task.query.filter_by(user_id=user_id, is_archived=False).all()
    categories = {c.id: c for c in Category.query.filter_by(user_id=user_id).all()}
    now = now_ist()
    today_date = now.date()

    # Weekly task completion chart (last 7 days in IST)
    weekly_completed_map: dict = defaultdict(int)
    weekly_created_map: dict = defaultdict(int)
    monthly_completed_map: dict = defaultdict(int)

    for task in tasks:
        if task.created_at:
            c_ist = to_ist(task.created_at)
            if c_ist:
                weekly_created_map[c_ist.date()] += 1
        if task.status == "Completed" and task.completed_at:
            d_ist = to_ist(task.completed_at)
            if d_ist:
                weekly_completed_map[d_ist.date()] += 1
                monthly_completed_map[d_ist.date()] += 1

    weekly_chart = []
    for offset in range(6, -1, -1):
        day = today_date - timedelta(days=offset)
        weekly_chart.append(
            {
                "date": day.strftime("%d %b"),
                "day": day.strftime("%a"),
                "completed": weekly_completed_map.get(day, 0),
                "created": weekly_created_map.get(day, 0),
            }
        )

    # Monthly productivity chart (last 4 weeks grouped)
    monthly_chart = []
    for week_idx in range(3, -1, -1):
        end_d = today_date - timedelta(days=week_idx * 7)
        start_d = end_d - timedelta(days=6)
        count = sum(
            monthly_completed_map.get(start_d + timedelta(days=d), 0)
            for d in range(7)
        )
        monthly_chart.append(
            {
                "label": f"{start_d.strftime('%d %b')} - {end_d.strftime('%d %b')}",
                "completed": count,
            }
        )

    priority_counts = Counter(t.priority for t in tasks)
    priority_chart = [
        {"name": p, "value": priority_counts.get(p, 0)}
        for p in PRIORITY_LEVELS
    ]

    status_counts = Counter(t.status for t in tasks)
    status_chart = [
        {"name": s, "value": status_counts.get(s, 0)}
        for s in STATUS_LEVELS
    ]

    cat_counts: dict[str, dict] = {}
    for task in tasks:
        cat = categories.get(task.category_id)
        cname = cat.name if cat else "Uncategorized"
        ccolor = cat.color if cat else "#94a3b8"
        if cname not in cat_counts:
            cat_counts[cname] = {"name": cname, "value": 0, "completed": 0, "color": ccolor}
        cat_counts[cname]["value"] += 1
        if task.status == "Completed":
            cat_counts[cname]["completed"] += 1

    # Priority-based recommendations
    priority_rank = {"Critical": 4, "High": 3, "Medium": 2, "Low": 1}
    open_tasks = [t for t in tasks if t.status != "Completed"]
    open_tasks.sort(
        key=lambda t: (
            1 if t.is_overdue else 0,
            priority_rank.get(t.priority, 1),
            -(t.due_date.timestamp() if t.due_date else 9999999999),
        ),
        reverse=True,
    )

    suggestions = []
    for t in open_tasks[:4]:
        reason = "Overdue — handle first" if t.is_overdue else f"{t.priority} priority"
        suggestions.append(
            {
                "task_id": t.id,
                "title": t.title,
                "priority": t.priority,
                "due_date": t.to_dict(include_details=False)["due_date"],
                "reason": reason,
            }
        )

    return {
        "weekly_completion": weekly_chart,
        "monthly_productivity": monthly_chart,
        "priority_distribution": priority_chart,
        "status_distribution": status_chart,
        "category_distribution": list(cat_counts.values()),
        "priority_suggestions": suggestions,
    }
