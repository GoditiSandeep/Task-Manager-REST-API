import json
import re
from datetime import timedelta
import requests
from flask import current_app
from app.models import Task
from app.services.analytics_service import compute_dashboard_stats
from app.utils.timezone import now_ist


def get_ai_status() -> dict:
    provider = current_app.config.get("AI_PROVIDER", "none").lower()
    openai_key = current_app.config.get("OPENAI_API_KEY", "")
    gemini_key = current_app.config.get("GEMINI_API_KEY", "")

    if provider == "openai" and openai_key:
        return {"configured": True, "provider": "openai", "mode": "live", "model": current_app.config.get("OPENAI_MODEL")}
    if provider == "gemini" and gemini_key:
        return {"configured": True, "provider": "gemini", "mode": "live", "model": current_app.config.get("GEMINI_MODEL")}
    if openai_key:
        return {"configured": True, "provider": "openai", "mode": "live", "model": current_app.config.get("OPENAI_MODEL")}
    if gemini_key:
        return {"configured": True, "provider": "gemini", "mode": "live", "model": current_app.config.get("GEMINI_MODEL")}

    return {
        "configured": False,
        "provider": "demo",
        "mode": "demo",
        "model": None,
        "notice": "No external LLM API key is configured. Running in transparent Demo Preview mode using structured planning templates.",
    }


def _call_live_llm(prompt: str) -> str | None:
    status = get_ai_status()
    if not status["configured"]:
        return None

    try:
        if status["provider"] == "openai":
            resp = requests.post(
                "https://api.openai.com/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {current_app.config['OPENAI_API_KEY']}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": status["model"] or "gpt-4o-mini",
                    "messages": [
                        {
                            "role": "system",
                            "content": "You are a productivity planning assistant for Indian students and professionals using IST. Respond concisely in clean JSON when asked.",
                        },
                        {"role": "user", "content": prompt},
                    ],
                    "temperature": 0.4,
                },
                timeout=20,
            )
            resp.raise_for_status()
            return resp.json()["choices"][0]["message"]["content"]

        if status["provider"] == "gemini":
            model = status["model"] or "gemini-2.0-flash"
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={current_app.config['GEMINI_API_KEY']}"
            resp = requests.post(
                url,
                json={"contents": [{"parts": [{"text": prompt}]}]},
                timeout=20,
            )
            resp.raise_for_status()
            candidates = resp.json().get("candidates", [])
            if candidates:
                return candidates[0]["content"]["parts"][0]["text"]
    except Exception as exc:
        current_app.logger.warning("Live AI call failed, falling back to structured response: %s", exc)
    return None


def _extract_days(text: str, default_days: int = 15) -> int:
    match = re.search(r"(\d+)\s*day", text.lower())
    if match:
        return max(2, min(60, int(match.group(1))))
    return default_days


def generate_tasks_from_prompt(goal_text: str) -> dict:
    status = get_ai_status()
    days = _extract_days(goal_text, default_days=15)
    now = now_ist()

    if status["configured"]:
        llm_prompt = (
            f"Break this goal into 5 actionable tasks with title, description, priority (Low/Medium/High/Critical), "
            f"estimated_minutes, and due_in_days (within {days} days). Return ONLY a JSON array.\nGoal: {goal_text}"
        )
        raw = _call_live_llm(llm_prompt)
        if raw:
            try:
                json_match = re.search(r"\[.*\]", raw, re.DOTALL)
                parsed = json.loads(json_match.group(0) if json_match else raw)
                tasks = []
                for item in parsed[:6]:
                    offset = max(1, min(days, int(item.get("due_in_days", 2))))
                    tasks.append(
                        {
                            "title": str(item.get("title", "Planned Task"))[:180],
                            "description": str(item.get("description", "")),
                            "priority": item.get("priority", "Medium")
                            if item.get("priority") in ("Low", "Medium", "High", "Critical")
                            else "Medium",
                            "estimated_minutes": int(item.get("estimated_minutes", 45)),
                            "due_date": (now + timedelta(days=offset)).replace(hour=20, minute=0, second=0).isoformat(),
                            "subtasks": item.get("subtasks", []),
                        }
                    )
                return {"mode": "live", "provider": status["provider"], "tasks": tasks}
            except Exception:
                pass

    lower = goal_text.lower()
    if "exam" in lower or "semester" in lower or "study" in lower:
        step1 = max(1, days // 5)
        step2 = max(2, (days * 2) // 5)
        step3 = max(3, (days * 3) // 5)
        step4 = max(4, (days * 4) // 5)
        templates = [
            ("Audit Syllabus & Gather Previous Question Papers", "List high-weightage modules and mark weak chapters.", "Critical", 45, step1, ["Collect last 3 years papers", "Highlight recurring 10-mark topics"]),
            ("Master Core Theory & Concept Notes (Phase 1)", "Cover Units 1-3 with concise formula and diagram sheets.", "High", 120, step2, ["Unit 1 summary sheet", "Unit 2 & 3 problem sets"]),
            ("Solve Numericals & Lab Case Studies (Phase 2)", "Practice timed problem-solving for Units 4-5.", "High", 120, step3, ["Complete 15 practice problems", "Review common mistakes"]),
            ("Timed Mock Test & Error Log Review", "Simulate 3-hour exam conditions in the morning IST slot.", "Critical", 180, step4, ["Attempt full mock paper", "Revise missed concepts"]),
            ("Final Rapid Revision & Formula Flashcards", "Light review of summary notes before exam day.", "Medium", 60, days, ["Review flashcards", "Sleep 7+ hours before exam"]),
        ]
    else:
        templates = [
            (f"Define Scope & Milestones for: {goal_text[:70]}", "Clarify deliverables, timeline, and required resources.", "High", 45, max(1, days // 4), ["Write clear checklist", "Identify blockers"]),
            ("Execute Core Deliverable Sprint 1", "Complete the primary foundational work block.", "Critical", 90, max(2, days // 2), ["Draft initial implementation", "Verify requirements"]),
            ("Review, Test & Polish Quality", "Audit progress against goals and fix gaps.", "High", 60, max(3, (days * 3) // 4), ["Run quality checklist", "Refine edge cases"]),
            ("Final Delivery & Retrospective", "Ship final output and document key takeaways.", "Medium", 40, days, ["Publish or submit deliverable", "Archive completed notes"]),
        ]

    tasks = []
    for title, desc, priority, mins, offset, subtasks in templates:
        tasks.append(
            {
                "title": title,
                "description": desc,
                "priority": priority,
                "estimated_minutes": mins,
                "due_date": (now + timedelta(days=offset)).replace(hour=20, minute=0, second=0).isoformat(),
                "subtasks": [{"title": s, "is_completed": False} for s in subtasks],
            }
        )

    return {
        "mode": "demo",
        "provider": "demo",
        "notice": "Demo Preview: Generated structured IST schedule without an external LLM API key.",
        "tasks": tasks,
    }


def breakdown_task_title(title: str, description: str = "") -> dict:
    status = get_ai_status()
    if status["configured"]:
        raw = _call_live_llm(
            f"Break this task into 4 concise subtasks (JSON array of strings only). Task: {title}. Context: {description}"
        )
        if raw:
            try:
                match = re.search(r"\[.*\]", raw, re.DOTALL)
                items = json.loads(match.group(0) if match else raw)
                return {
                    "mode": "live",
                    "provider": status["provider"],
                    "subtasks": [str(x)[:180] for x in items[:6]],
                }
            except Exception:
                pass

    return {
        "mode": "demo",
        "provider": "demo",
        "notice": "Demo Preview: Structured subtask breakdown.",
        "subtasks": [
            f"Clarify requirements and references for '{title[:60]}'",
            "Complete first 50% core execution block (25-min Pomodoro)",
            "Verify quality, edge cases, and formatting",
            "Finalize and mark deliverables complete",
        ],
    }


def generate_user_recommendations(user_id: int, daily_goal: int = 5) -> dict:
    status = get_ai_status()
    stats = compute_dashboard_stats(user_id, daily_goal=daily_goal)
    tasks = Task.query.filter_by(user_id=user_id, is_archived=False).all()
    overdue = [t for t in tasks if t.is_overdue]
    open_tasks = [t for t in tasks if t.status != "Completed"]

    tips = []
    if overdue:
        tips.append(
            f"Triage {len(overdue)} overdue task(s) first — start with '{overdue[0].title}' or reschedule unrealistic deadlines."
        )
    if stats["daily_completed"] < daily_goal:
        remaining = daily_goal - stats["daily_completed"]
        tips.append(f"Complete {remaining} more task(s) today before 9:00 PM IST to hit your daily goal of {daily_goal}.")
    else:
        tips.append("You have already hit today's daily goal! Use extra time for Skill Upskilling or tomorrow's prep.")

    critical_count = sum(1 for t in open_tasks if t.priority == "Critical")
    if critical_count > 0:
        tips.append(f"Block a 90-minute deep-work session in the morning for your {critical_count} Critical priority task(s).")
    if not open_tasks:
        tips.append("Your queue is clear! Create your next study or sprint milestone in the planner.")

    summary_text = (
        f"Completion rate is {stats['completion_percentage']}% ({stats['completed_tasks']}/{stats['total_tasks']} tasks), "
        f"with a Productivity Score of {stats['productivity_score']}/100 and {stats['weekly_completed']} tasks finished in the last 7 days."
    )

    if status["configured"]:
        llm_raw = _call_live_llm(
            f"Give 3 concise productivity recommendations in bullet points based on: {summary_text}, overdue={len(overdue)}."
        )
        if llm_raw:
            return {
                "mode": "live",
                "provider": status["provider"],
                "summary": summary_text,
                "recommendations": [line.strip("-• ").strip() for line in llm_raw.splitlines() if line.strip()][:5],
                "overdue_recovery": [{"id": t.id, "title": t.title, "priority": t.priority} for t in overdue[:5]],
            }

    return {
        "mode": "demo",
        "provider": "demo",
        "notice": "Demo Preview: Insights computed directly from your live database metrics.",
        "summary": summary_text,
        "recommendations": tips,
        "overdue_recovery": [{"id": t.id, "title": t.title, "priority": t.priority} for t in overdue[:5]],
    }
