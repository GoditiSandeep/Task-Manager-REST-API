import { api } from "./api";
import {
  ActivityItem,
  AIGeneratedTask,
  AIStatus,
  AnalyticsData,
  Category,
  DashboardStats,
  NotificationItem,
  Priority,
  Project,
  RecurrencePattern,
  Task,
  TaskComment,
  TaskStatus,
} from "../types";

export interface TaskFilterParams {
  status?: string;
  priority?: string;
  category_id?: number;
  project_id?: number;
  search?: string;
  overdue?: boolean;
  is_archived?: boolean;
  sort_by?: string;
  sort_order?: "asc" | "desc";
  page?: number;
  per_page?: number;
}

export interface TaskCreatePayload {
  title: string;
  description?: string;
  category_id?: number | null;
  project_id?: number | null;
  priority?: Priority;
  status?: TaskStatus;
  start_date?: string | null;
  due_date?: string | null;
  estimated_minutes?: number | null;
  actual_minutes?: number | null;
  is_recurring?: boolean;
  recurrence_pattern?: RecurrencePattern;
  tags?: string[];
  subtasks?: { title: string; is_completed?: boolean }[];
  dependency_ids?: number[];
}

export const taskService = {
  async list(params: TaskFilterParams = {}) {
    const res = await api.get("/tasks", { params });
    return {
      tasks: res.data.data.tasks as Task[],
      meta: res.data.meta as { page: number; per_page: number; total: number; pages: number },
    };
  },

  async create(payload: TaskCreatePayload) {
    const res = await api.post("/tasks", payload);
    return res.data.data.task as Task;
  },

  async update(id: number, payload: Partial<TaskCreatePayload> & { is_archived?: boolean; progress?: number }) {
    const res = await api.patch(`/tasks/${id}`, payload);
    return res.data.data.task as Task;
  },

  async remove(id: number) {
    await api.delete(`/tasks/${id}`);
  },

  async duplicate(id: number) {
    const res = await api.post(`/tasks/${id}/duplicate`);
    return res.data.data.task as Task;
  },

  async archive(id: number) {
    const res = await api.patch(`/tasks/${id}/archive`);
    return res.data.data.task as Task;
  },

  async restore(id: number) {
    const res = await api.patch(`/tasks/${id}/restore`);
    return res.data.data.task as Task;
  },

  async bulkUpdate(task_ids: number[], updates: { status?: TaskStatus; priority?: Priority; is_archived?: boolean }) {
    const res = await api.post("/tasks/bulk-update", { task_ids, ...updates });
    return res.data.data;
  },

  async addSubtask(taskId: number, title: string) {
    const res = await api.post(`/tasks/${taskId}/subtasks`, { title });
    return res.data.data.task as Task;
  },

  async toggleSubtask(taskId: number, subtaskId: number, is_completed: boolean) {
    const res = await api.patch(`/tasks/${taskId}/subtasks/${subtaskId}`, { is_completed });
    return res.data.data.task as Task;
  },

  async deleteSubtask(taskId: number, subtaskId: number) {
    const res = await api.delete(`/tasks/${taskId}/subtasks/${subtaskId}`);
    return res.data.data.task as Task;
  },

  async listComments(taskId: number) {
    const res = await api.get(`/tasks/${taskId}/comments`);
    return res.data.data.comments as TaskComment[];
  },

  async addComment(taskId: number, content: string) {
    const res = await api.post(`/tasks/${taskId}/comments`, { content });
    return res.data.data.comment as TaskComment;
  },

  async getDashboardStats() {
    const res = await api.get("/dashboard/stats");
    return res.data.data as DashboardStats;
  },

  async getAnalytics() {
    const res = await api.get("/analytics");
    return res.data.data as AnalyticsData;
  },

  async listCategories() {
    const res = await api.get("/categories");
    return res.data.data.categories as Category[];
  },

  async createCategory(payload: { name: string; color: string; icon?: string }) {
    const res = await api.post("/categories", payload);
    return res.data.data.category as Category;
  },

  async deleteCategory(id: number) {
    await api.delete(`/categories/${id}`);
  },

  async listProjects() {
    const res = await api.get("/projects");
    return res.data.data.projects as Project[];
  },

  async createProject(payload: { name: string; description?: string; color: string; status?: string }) {
    const res = await api.post("/projects", payload);
    return res.data.data.project as Project;
  },

  async deleteProject(id: number) {
    await api.delete(`/projects/${id}`);
  },

  async listNotifications() {
    const res = await api.get("/notifications");
    return res.data.data as { notifications: NotificationItem[]; unread_count: number };
  },

  async markNotificationRead(id: number) {
    await api.patch(`/notifications/${id}/read`);
  },

  async markAllNotificationsRead() {
    await api.post("/notifications/read-all");
  },

  async listActivity() {
    const res = await api.get("/activity");
    return res.data.data.activities as ActivityItem[];
  },

  async getAiStatus() {
    const res = await api.get("/ai/status");
    return res.data.data as AIStatus;
  },

  async aiGenerateTasks(prompt: string) {
    const res = await api.post("/ai/generate-tasks", { prompt });
    return res.data.data as { mode: "live" | "demo"; provider: string; notice?: string; tasks: AIGeneratedTask[] };
  },

  async aiBreakdown(title: string, description?: string) {
    const res = await api.post("/ai/breakdown", { title, description });
    return res.data.data as { mode: "live" | "demo"; notice?: string; subtasks: string[] };
  },

  async aiRecommendations() {
    const res = await api.get("/ai/recommendations");
    return res.data.data as {
      mode: "live" | "demo";
      notice?: string;
      summary: string;
      recommendations: string[];
      overdue_recovery: { id: number; title: string; priority: Priority }[];
    };
  },
};
