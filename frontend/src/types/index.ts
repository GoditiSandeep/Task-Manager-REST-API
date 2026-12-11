export type Priority = "Low" | "Medium" | "High" | "Critical";
export type TaskStatus = "To Do" | "In Progress" | "Completed" | "On Hold";
export type RecurrencePattern = "none" | "daily" | "weekdays" | "weekly" | "monthly";
export type LanguageCode = "en" | "te" | "hi";

export interface User {
  id: number;
  name: string;
  username: string | null;
  email: string;
  phone: string | null;
  role: string;
  timezone: string;
  preferred_language: LanguageCode;
  daily_goal: number;
  bio?: string | null;
  avatar_color: string;
  is_demo: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface Category {
  id: number;
  user_id: number;
  name: string;
  color: string;
  icon: string;
  is_default: boolean;
  created_at: string | null;
}

export interface Tag {
  id: number;
  name: string;
  color: string;
}

export interface Project {
  id: number;
  user_id: number;
  name: string;
  description?: string;
  color: string;
  status: "active" | "paused" | "completed";
  created_at: string | null;
}

export interface Subtask {
  id: number;
  task_id: number;
  title: string;
  is_completed: boolean;
  position: number;
}

export interface TaskComment {
  id: number;
  task_id: number;
  user_id: number;
  author_name: string;
  content: string;
  created_at: string | null;
}

export interface Task {
  id: number;
  user_id: number;
  category_id: number | null;
  category: Category | null;
  project_id: number | null;
  project: { id: number; name: string; color: string } | null;
  title: string;
  description: string;
  priority: Priority;
  status: TaskStatus;
  start_date: string | null;
  due_date: string | null;
  estimated_minutes: number | null;
  actual_minutes: number | null;
  is_recurring: boolean;
  recurrence_pattern: RecurrencePattern;
  is_archived: boolean;
  is_overdue: boolean;
  progress: number;
  completed_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  tags: Tag[];
  subtasks: Subtask[];
  subtask_stats: { total: number; completed: number };
  dependency_ids?: number[];
  comments_count?: number;
}

export interface NotificationItem {
  id: number;
  task_id: number | null;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string | null;
}

export interface ActivityItem {
  id: number;
  task_id: number | null;
  action: string;
  entity_type: string;
  details: string;
  created_at: string | null;
}

export interface DashboardStats {
  total_tasks: number;
  completed_tasks: number;
  pending_tasks: number;
  todo_tasks: number;
  in_progress_tasks: number;
  on_hold_tasks: number;
  overdue_tasks: number;
  completion_percentage: number;
  daily_completed: number;
  daily_goal: number;
  weekly_completed: number;
  monthly_completed: number;
  productivity_score: number;
  upcoming_deadlines: Task[];
  recent_activity: ActivityItem[];
}

export interface AnalyticsData {
  weekly_completion: { date: string; day: string; completed: number; created: number }[];
  monthly_productivity: { label: string; completed: number }[];
  priority_distribution: { name: string; value: number }[];
  status_distribution: { name: string; value: number }[];
  category_distribution: { name: string; value: number; completed: number; color: string }[];
  priority_suggestions: {
    task_id: number;
    title: string;
    priority: Priority;
    due_date: string | null;
    reason: string;
  }[];
}

export interface AIStatus {
  configured: boolean;
  provider: string;
  mode: "live" | "demo";
  model?: string | null;
  notice?: string;
}

export interface AIGeneratedTask {
  title: string;
  description: string;
  priority: Priority;
  estimated_minutes: number;
  due_date: string;
  subtasks: { title: string; is_completed?: boolean }[];
}
