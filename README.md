Task Manager REST API

A full-stack Task Management application built using React, TypeScript, Flask, and PostgreSQL.

🚀 Live Demo

Live Application: https://frontend-sigma-six-23.vercel.app/

GitHub Repository: https://github.com/GoditiSandeep/Task-Manager-REST-API

✨ Features

- User Registration and Login
- JWT Authentication
- Create, Read, Update and Delete Tasks
- Mark Tasks as Completed
- PostgreSQL Database Integration
- Persistent Task Storage
- Responsive User Interface

🛠️ Tech Stack

- Frontend: React, TypeScript, Vite
- Backend: Python, Flask
- Database: PostgreSQL
- Authentication: JWT
- Deployment: Vercel and Render

🌐 Deployment

- Frontend: Vercel
- Backend: Render
- Database: PostgreSQL

👨‍💻 Developer

Godithi Kiran Sri Sai Sandeep



# TASK MANAGER REST API

> Advanced Full-Stack AI-Powered Task Management Platform built with **Flask**, **PostgreSQL / SQLite**, **JWT**, **React**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, and **Recharts**.

---

## 1. Project Overview

**TASK MANAGER REST API** is a centralized full-stack productivity and task management platform designed for college students, working professionals, freelancers, job seekers, startup teams, and users across India. It pairs a modular Flask + SQLAlchemy REST backend (with JWT authentication, refresh rotation, token revocation, and OpenAPI Swagger documentation) with a responsive React + TypeScript SaaS dashboard built around Indian Standard Time (**IST / Asia/Kolkata**).

---

## 2. Problem Statement

Many students and professionals juggle disconnected to-do apps, static spreadsheets, and sticky notes, leading to missed deadlines, unclear task priorities, zero visibility into weekly productivity, and timezone mismatches. Existing lightweight tools rarely expose clean, well-tested REST APIs alongside interactive visual analytics and goal breakdown.

---

## 3. Objectives

- Build a secure, scalable REST API using Flask application factory architecture, Marshmallow validation, and SQLAlchemy ORM.
- Support PostgreSQL as the primary database with seamless SQLite fallback for immediate local setup and evaluation.
- Deliver a modern SaaS frontend with List, Kanban (drag-and-drop), and IST Calendar views.
- Provide real database-backed dashboard KPIs, Recharts analytics, daily/weekly/monthly reports, and an AI Productivity Assistant (with transparent Live LLM vs Demo Preview mode).
- Ensure full automated Pytest coverage, clean OpenAPI/Postman documentation, and containerized Docker deployment.

---

## 4. Key Features

### Authentication & Security
- User registration, login, logout (JWT blocklist revocation), and refresh token rotation (`Flask-JWT-Extended`).
- Werkzeug password hashing (`password_hash` is never serialized in API responses).
- Strict per-user task, category, project, and notification isolation.
- In-memory sliding-window rate limiting on auth routes, CORS configuration, and Marshmallow schema validation.
- Ephemeral **Launch Instant Demo Sandbox** endpoint (`POST /api/auth/demo-sandbox`) that creates a seeded workspace without embedding permanent demo passwords in source code.

### Advanced Task Management
- Full CRUD (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) with pagination, search, multi-filter, and sorting.
- Priority levels (`Low`, `Medium`, `High`, `Critical`) and Status workflow (`To Do`, `In Progress`, `Completed`, `On Hold`).
- Subtasks checklist with automatic progress calculation, tags, task dependencies, comments/progress notes, duplicate, archive, restore, and bulk update.
- Recurring task schedules (`daily`, `weekdays`, `weekly`, `monthly`) that automatically schedule the next occurrence upon completion.
- Automatic overdue detection and in-app deadline notifications.

### Multiple Views & Smart Productivity
- **List View** with bulk actions and pagination.
- **Kanban Board** with HTML5 drag-and-drop status persistence.
- **Calendar View** plotting due dates in IST (`Asia/Kolkata`).
- **Daily, Weekly & Monthly Planner & Reports** with a weighted Productivity Score (0–100).
- **India-Focused UX**: Live IST clock, Indian date formatting (`en-IN`), student/career starter categories, and English / Telugu (`తెలుగు`) / Hindi (`हिन्दी`) language-ready architecture.

### AI Productivity Assistant
- Natural-language goal breakdown (e.g., *"Prepare for my semester examinations within 15 days."*), subtask suggestions, and overdue recovery recommendations.
- Supports configurable **OpenAI** or **Google Gemini** API keys via `backend/.env`.
- Automatically and transparently switches to **Demo Preview Mode** when no external LLM API key is configured.

---

## 5. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Python 3.10+, Flask 3.1, Flask-SQLAlchemy, Flask-Migrate (Alembic), Flask-JWT-Extended, Flask-CORS, Marshmallow 4, Pytest |
| **Database** | PostgreSQL (via `psycopg[binary]`), SQLite fallback (`backend/instance/task_manager.db`) |
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS 4, Framer Motion, Recharts, Lucide React, Axios, React Router v7 |
| **API Docs & DevOps** | OpenAPI 3.0 + Swagger UI (`/api/docs`), Postman Collection (`docs/postman_collection.json`), Docker & Docker Compose |

---

## 6. System Architecture

```text
┌───────────────────────────┐        Axios + JWT (Bearer)       ┌──────────────────────────────┐
│   React + TypeScript UI   │  ──────────────────────────────►  │     Flask REST API (/api)    │
│  (Vite, Tailwind, Charts) │  ◄──────────────────────────────  │  Routes -> Marshmallow ->    │
└───────────────────────────┘        JSON Responses (IST)       │  Services -> SQLAlchemy ORM  │
                                                                └──────────────┬───────────────┘
                                                                               │
                                                      ┌────────────────────────┴───────────────────────┐
                                                      ▼                                                ▼
                                        ┌───────────────────────────┐                    ┌───────────────────────────┐
                                        │  PostgreSQL (Production)  │                    │  SQLite (Local Fallback)  │
                                        └───────────────────────────┘                    └───────────────────────────┘
```

---

## 7. Database Design

Core relational models defined in `backend/app/models/`:
- **User**: `id`, `name`, `email` (unique indexed), `password_hash`, `timezone`, `preferred_language`, `daily_goal`, `is_demo`, `created_at`, `updated_at`
- **Task**: `id`, `user_id` (FK), `category_id` (FK), `project_id` (FK), `title`, `description`, `priority`, `status`, `start_date`, `due_date`, `estimated_minutes`, `actual_minutes`, `is_recurring`, `recurrence_pattern`, `is_archived`, `progress`, `completed_at`, composite indexes on `(user_id, status)`, `(user_id, due_date)`, `(user_id, priority)`
- **Subtask**: `id`, `task_id` (FK), `title`, `is_completed`, `position`
- **TaskDependency**: `id`, `task_id` (FK), `depends_on_task_id` (FK)
- **Category & Tag & `task_tags`**: Per-user unique categories and many-to-many tags
- **Project, Team, TeamMember**: Relational structures for project grouping and future team collaboration expansion
- **Notification & ActivityLog & Comment & TokenBlocklist**: In-app alerts, audit logs, task notes, and JWT revocation tracking

---

## 8. Folder Structure

```text
Task-Manager-REST-API/
├── backend/
│   ├── app/
│   │   ├── models/          # SQLAlchemy models (User, Task, Subtask, Category, Tag, Project, Notification, ActivityLog, Team)
│   │   ├── routes/          # Blueprints (auth_routes, task_routes, meta_routes, ai_routes, docs_routes)
│   │   ├── schemas/         # Marshmallow validation schemas
│   │   ├── services/        # Business logic (task_service, analytics_service, ai_service, seed_service)
│   │   ├── utils/           # IST timezone helpers, rate limiter, JSON response helpers
│   │   ├── __init__.py      # Flask application factory & CLI commands
│   │   └── extensions.py    # Shared SQLAlchemy, Migrate, JWT, CORS instances
│   ├── migrations/          # Alembic database migrations
│   ├── tests/               # Pytest automated test suite
│   ├── config.py            # Development, Testing, Production configurations
│   ├── run.py               # Application entry point
│   ├── requirements.txt
│   ├── .env.example
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/      # TaskModal, Badges, Skeleton, ConfirmDialog, ProtectedRoute
│   │   ├── contexts/        # AuthContext, ThemeContext, ToastContext
│   │   ├── layouts/         # DashboardLayout (collapsible sidebar, IST clock, notifications)
│   │   ├── pages/           # Landing, Login, Register, Dashboard, Tasks, Planner, Analytics, AI Assistant, Categories, Profile
│   │   ├── services/        # Axios API client & taskService
│   │   ├── types/           # TypeScript interfaces
│   │   ├── utils/           # IST date formatting & i18n translations (EN/TE/HI)
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   ├── vite.config.ts
│   ├── nginx.conf
│   ├── .env.example
│   └── Dockerfile
├── docs/
│   └── postman_collection.json
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## 9. Installation & Local Setup

### Prerequisites
- Python 3.10+
- Node.js 18+ & npm
- PostgreSQL 15+ (optional locally — SQLite is automatically used if `DATABASE_URL` is unset)

### Backend Setup

```bash
cd backend
python -m venv .venv

# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env    # Optional: configure PostgreSQL DATABASE_URL or AI keys

# Initialize / migrate database
flask --app run.py db upgrade

# Optional: seed a local demo user via CLI (no hardcoded password in source)
flask --app run.py seed-demo --email student@example.com --password YourDemoPassword123 --name "Aarav"

# Start Flask API server (http://127.0.0.1:5000)
python run.py
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser. Vite automatically proxies `/api` requests to `http://127.0.0.1:5000`.

---

## 10. Environment Configuration

Copy `backend/.env.example` to `backend/.env` and customize:
- `SECRET_KEY` / `JWT_SECRET_KEY`: Random production secrets.
- `DATABASE_URL`: Set to `postgresql+psycopg://user:password@localhost:5432/task_manager_db` for PostgreSQL, or leave empty for automatic SQLite fallback (`backend/instance/task_manager.db`).
- `AI_PROVIDER`: `none` (Demo Preview), `openai`, or `gemini`, along with `OPENAI_API_KEY` or `GEMINI_API_KEY`.
- `DEFAULT_TIMEZONE`: Defaults to `Asia/Kolkata`.

---

## 11. API Documentation

- **Interactive Swagger UI**: `http://127.0.0.1:5000/api/docs`
- **OpenAPI 3.0 Spec**: `http://127.0.0.1:5000/api/openapi.json`
- **Postman Collection**: [docs/postman_collection.json](docs/postman_collection.json)

### Core Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register a new account |
| `POST` | `/api/auth/login` | Authenticate & receive JWT access + refresh tokens |
| `POST` | `/api/auth/demo-sandbox` | Create an ephemeral seeded demo workspace |
| `POST` | `/api/auth/refresh` | Refresh expired access token |
| `POST` | `/api/auth/logout` | Revoke active JWT token |
| `GET` | `/api/auth/me` | Fetch authenticated user info |
| `GET / POST` | `/api/tasks` | List (filter, search, sort, paginate) or create tasks |
| `GET / PUT / PATCH / DELETE` | `/api/tasks/{id}` | Retrieve, update, or delete an owned task |
| `POST` | `/api/tasks/{id}/duplicate` | Duplicate task and subtasks |
| `PATCH` | `/api/tasks/{id}/archive` & `/restore` | Archive or restore task |
| `POST` | `/api/tasks/bulk-update` | Bulk update status/priority/archive state |
| `GET` | `/api/dashboard/stats` | Live KPI metrics & upcoming deadlines |
| `GET` | `/api/analytics` | Weekly/monthly trends, priority/status/category charts |
| `GET / POST` | `/api/categories` & `/api/projects` | Manage categories and projects |
| `GET / PATCH` | `/api/notifications` & `/api/notifications/{id}/read` | In-app deadline & completion alerts |
| `GET / PATCH` | `/api/profile` | Profile preferences (timezone, language, daily goal) |
| `GET / POST` | `/api/ai/status`, `/generate-tasks`, `/breakdown`, `/recommendations` | AI Productivity Assistant endpoints |

---

## 12. Automated Testing

Run the Pytest suite from `backend/`:

```bash
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

Run the frontend TypeScript check and production Vite build from `frontend/`:

```bash
cd frontend
npm run build
```

---

## 13. Deployment (Docker Compose + PostgreSQL)

```bash
docker compose up --build -d
```

Services started:
- `postgres`: PostgreSQL 16 with persistent `pgdata` volume
- `backend`: Flask REST API on port `5000`
- `frontend`: Nginx serving the production React build on port `3000` and proxying `/api/` to `backend:5000`

---

## 14. Screenshots

> Run the application locally (`http://localhost:5173`), click **Launch Instant Demo**, and capture screenshots of the Landing Page, Dashboard, Kanban Board, Calendar View, Analytics, and AI Assistant for your presentation deck.

---

## 15. Future Enhancements

- Full multi-user **Team Collaboration** workflows (team invitations, shared workspaces, role-based permissions, and WebSocket live updates—database tables `teams` and `team_members` are already modeled in `app/models/project.py`).
- Background Celery + Redis digest jobs and email/browser push notifications.
- Official Indian public holiday feed integration from a verified calendar API.

---

## 16. Developer Information

- **Project Title**: TASK MANAGER REST API
- **Repository**: https://github.com/GoditiSandeep/Task-Manager-REST-API
- **Maintainer**: Sandeep Goditi
