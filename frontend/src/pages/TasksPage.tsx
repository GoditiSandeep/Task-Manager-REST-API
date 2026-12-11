import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Archive,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  Kanban,
  List,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { Category, Priority, Project, Task, TaskStatus } from "../types";
import { taskService } from "../services/taskService";
import { extractErrorMessage } from "../services/api";
import { useToast } from "../contexts/ToastContext";
import { PriorityBadge, StatusBadge } from "../components/Badges";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { TaskModal } from "../components/TaskModal";
import { CardSkeleton } from "../components/Skeleton";
import { formatIstDate, getIstDateKey } from "../utils/dateIst";

type ViewMode = "list" | "kanban" | "calendar";

interface TasksPageProps {
  presetFilter?: "all" | "completed" | "overdue";
  externalRefresh?: number;
  onTasksMutated?: () => void;
}

const KANBAN_COLUMNS: TaskStatus[] = ["To Do", "In Progress", "Completed", "On Hold"];

export const TasksPage: React.FC<TasksPageProps> = ({
  presetFilter = "all",
  externalRefresh = 0,
  onTasksMutated,
}) => {
  const { showToast } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(presetFilter === "completed" ? "Completed" : "");
  const [priorityFilter, setPriorityFilter] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [showArchived, setShowArchived] = useState(false);
  const [sortBy, setSortBy] = useState("due_date");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);

  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  useEffect(() => {
    setStatusFilter(presetFilter === "completed" ? "Completed" : "");
    setPage(1);
  }, [presetFilter]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [taskRes, cats, projs] = await Promise.all([
        taskService.list({
          search: search.trim() || undefined,
          status: statusFilter || undefined,
          priority: priorityFilter || undefined,
          category_id: categoryFilter ? Number(categoryFilter) : undefined,
          overdue: presetFilter === "overdue" ? true : undefined,
          is_archived: showArchived,
          sort_by: sortBy,
          sort_order: sortOrder,
          page: viewMode === "list" ? page : 1,
          per_page: viewMode === "list" ? 15 : 100,
        }),
        taskService.listCategories(),
        taskService.listProjects(),
      ]);
      setTasks(taskRes.tasks);
      setTotalPages(Math.max(1, taskRes.meta.pages));
      setTotalCount(taskRes.meta.total);
      setCategories(cats);
      setProjects(projs);
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  }, [
    search,
    statusFilter,
    priorityFilter,
    categoryFilter,
    presetFilter,
    showArchived,
    sortBy,
    sortOrder,
    page,
    viewMode,
    showToast,
  ]);

  useEffect(() => {
    fetchData();
  }, [fetchData, externalRefresh]);

  const notifyMutated = () => {
    fetchData();
    onTasksMutated?.();
  };

  const handleToggleComplete = async (task: Task) => {
    const nextStatus: TaskStatus = task.status === "Completed" ? "To Do" : "Completed";
    try {
      await taskService.update(task.id, { status: nextStatus });
      showToast(nextStatus === "Completed" ? "Task completed!" : "Task reopened.", "success");
      notifyMutated();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleDropOnColumn = async (targetStatus: TaskStatus) => {
    if (draggedTaskId == null) return;
    const task = tasks.find((t) => t.id === draggedTaskId);
    setDraggedTaskId(null);
    if (!task || task.status === targetStatus) return;

    try {
      await taskService.update(task.id, { status: targetStatus });
      showToast(`Moved to ${targetStatus}`, "success");
      notifyMutated();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleDuplicate = async (task: Task) => {
    try {
      await taskService.duplicate(task.id);
      showToast("Task duplicated.", "success");
      notifyMutated();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleArchiveToggle = async (task: Task) => {
    try {
      if (task.is_archived) {
        await taskService.restore(task.id);
        showToast("Task restored.", "success");
      } else {
        await taskService.archive(task.id);
        showToast("Task archived.", "info");
      }
      notifyMutated();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await taskService.remove(deleteTarget.id);
      showToast("Task deleted.", "info");
      setDeleteTarget(null);
      notifyMutated();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleBulkStatus = async (status: TaskStatus) => {
    if (selectedIds.length === 0) return;
    try {
      await taskService.bulkUpdate(selectedIds, { status });
      showToast(`Updated ${selectedIds.length} tasks to ${status}.`, "success");
      setSelectedIds([]);
      notifyMutated();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { dateStr: string | null; dayNum: number | null }[] = [];

    for (let i = 0; i < startOffset; i++) cells.push({ dateStr: null, dayNum: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, "0");
      const dd = String(d).padStart(2, "0");
      cells.push({ dateStr: `${year}-${mm}-${dd}`, dayNum: d });
    }
    return cells;
  }, [calendarMonth]);

  const pageTitle =
    presetFilter === "completed"
      ? "Completed Tasks"
      : presetFilter === "overdue"
      ? "Overdue Tasks"
      : "My Tasks";

  return (
    <div className="space-y-5">
      {/* Header & View Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{pageTitle}</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {totalCount} task(s) • Switch between List, Kanban drag-and-drop, and IST Calendar views.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
            {(
              [
                { id: "list", label: "List", icon: List },
                { id: "kanban", label: "Kanban", icon: Kanban },
                { id: "calendar", label: "Calendar", icon: CalendarIcon },
              ] as const
            ).map((v) => {
              const Icon = v.icon;
              return (
                <button
                  key={v.id}
                  onClick={() => setViewMode(v.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    viewMode === v.id
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {v.label}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => {
              setEditingTask(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-md hover:opacity-95"
          >
            <Plus className="h-4 w-4" /> New Task
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search tasks by title or description..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={priorityFilter}
          onChange={(e) => {
            setPriorityFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs font-medium"
        >
          <option value="">All Priorities</option>
          {(["Critical", "High", "Medium", "Low"] as Priority[]).map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>

        {presetFilter === "all" && (
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs font-medium"
          >
            <option value="">All Statuses</option>
            {KANBAN_COLUMNS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        )}

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs font-medium"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        <select
          value={`${sortBy}:${sortOrder}`}
          onChange={(e) => {
            const [col, ord] = e.target.value.split(":");
            setSortBy(col);
            setSortOrder(ord as "asc" | "desc");
          }}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs font-medium"
        >
          <option value="due_date:asc">Due Date (Earliest)</option>
          <option value="priority:desc">Priority (Highest)</option>
          <option value="created_at:desc">Newest First</option>
          <option value="title:asc">Title (A–Z)</option>
        </select>

        <button
          onClick={() => {
            setShowArchived((p) => !p);
            setPage(1);
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border ${
            showArchived
              ? "border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300"
              : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
          }`}
        >
          <Archive className="h-3.5 w-3.5" />
          {showArchived ? "Viewing Archived" : "Archived"}
        </button>
      </div>

      {/* Bulk Update Bar */}
      {selectedIds.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <span className="font-semibold text-indigo-700 dark:text-cyan-300">
            {selectedIds.length} task(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {KANBAN_COLUMNS.map((s) => (
              <button
                key={s}
                onClick={() => handleBulkStatus(s)}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-medium hover:bg-indigo-600 hover:text-white transition-colors"
              >
                Set {s}
              </button>
            ))}
            <button onClick={() => setSelectedIds([])} className="text-slate-500 hover:underline ml-2">
              Clear
            </button>
          </div>
        </motion.div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <CardSkeleton key={i} className="h-20" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/40 p-12 text-center">
          <CheckCircle2 className="h-10 w-10 text-indigo-500 mx-auto mb-3 opacity-80" />
          <h3 className="text-lg font-bold">No tasks match this view</h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Create a new task or adjust your filters to see items here.
          </p>
        </div>
      ) : viewMode === "list" ? (
        /* LIST VIEW */
        <div className="space-y-3">
          {tasks.map((task) => (
            <motion.div
              key={task.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`rounded-2xl border p-4 bg-white dark:bg-slate-900 shadow-sm transition-colors ${
                task.is_overdue
                  ? "border-rose-500/40 bg-rose-500/[0.02]"
                  : "border-slate-200 dark:border-slate-800 hover:border-indigo-500/40"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(task.id)}
                    onChange={() => toggleSelect(task.id)}
                    className="mt-1 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    aria-label={`Select ${task.title}`}
                  />
                  <button
                    onClick={() => handleToggleComplete(task)}
                    className={`mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                      task.status === "Completed"
                        ? "bg-emerald-500 border-emerald-500 text-white"
                        : "border-slate-300 dark:border-slate-600 hover:border-indigo-500"
                    }`}
                    title="Toggle completion"
                  >
                    {task.status === "Completed" && <CheckCircle2 className="h-3.5 w-3.5" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => {
                          setEditingTask(task);
                          setModalOpen(true);
                        }}
                        className={`text-left font-semibold text-sm sm:text-base hover:text-indigo-600 dark:hover:text-cyan-400 ${
                          task.status === "Completed" ? "line-through text-slate-400" : ""
                        }`}
                      >
                        {task.title}
                      </button>
                      {task.is_overdue && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-500">
                          OVERDUE
                        </span>
                      )}
                      {task.is_recurring && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-600 dark:text-cyan-300">
                          <Repeat className="h-2.5 w-2.5" /> {task.recurrence_pattern}
                        </span>
                      )}
                    </div>

                    {task.description && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{task.description}</p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <PriorityBadge priority={task.priority} />
                      <StatusBadge status={task.status} />
                      {task.category && (
                        <span
                          className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                          style={{ backgroundColor: `${task.category.color}20`, color: task.category.color }}
                        >
                          {task.category.name}
                        </span>
                      )}
                      {task.due_date && (
                        <span className="text-slate-500 dark:text-slate-400">Due: {formatIstDate(task.due_date)}</span>
                      )}
                      {task.subtask_stats.total > 0 && (
                        <span className="text-slate-500 dark:text-slate-400">
                          Subtasks: {task.subtask_stats.completed}/{task.subtask_stats.total} ({task.progress}%)
                        </span>
                      )}
                      {task.tags.map((tg) => (
                        <span key={tg.id} className="text-[11px] text-slate-500 dark:text-slate-400">
                          #{tg.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 self-end sm:self-center">
                  <button
                    onClick={() => {
                      setEditingTask(task);
                      setModalOpen(true);
                    }}
                    className="p-2 rounded-lg text-slate-400 hover:text-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    title="Edit task"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDuplicate(task)}
                    className="p-2 rounded-lg text-slate-400 hover:text-cyan-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    title="Duplicate task"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleArchiveToggle(task)}
                    className="p-2 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    title={task.is_archived ? "Restore task" : "Archive task"}
                  >
                    {task.is_archived ? <RotateCcw className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => setDeleteTarget(task)}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    title="Delete task"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-slate-500">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : viewMode === "kanban" ? (
        /* KANBAN BOARD */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {KANBAN_COLUMNS.map((colStatus) => {
            const columnTasks = tasks.filter((t) => t.status === colStatus);
            return (
              <div
                key={colStatus}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnColumn(colStatus)}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/60 p-3.5 min-h-[420px] flex flex-col"
              >
                <div className="flex items-center justify-between mb-3 px-1">
                  <StatusBadge status={colStatus} />
                  <span className="text-xs font-bold text-slate-500">{columnTasks.length}</span>
                </div>
                <div className="space-y-3 flex-1">
                  {columnTasks.map((task) => (
                    <motion.div
                      key={task.id}
                      layout
                      draggable
                      onDragStart={() => setDraggedTaskId(task.id)}
                      onClick={() => {
                        setEditingTask(task);
                        setModalOpen(true);
                      }}
                      className="cursor-grab active:cursor-grabbing rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-sm hover:border-indigo-500/40 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold leading-snug">{task.title}</p>
                        <PriorityBadge priority={task.priority} />
                      </div>
                      {task.due_date && (
                        <p className={`mt-2 text-[11px] ${task.is_overdue ? "text-rose-500 font-semibold" : "text-slate-500"}`}>
                          Due {formatIstDate(task.due_date)}
                        </p>
                      )}
                      {task.subtask_stats.total > 0 && (
                        <div className="mt-2.5">
                          <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${task.progress}%` }} />
                          </div>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* CALENDAR VIEW */
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold">
              {calendarMonth.toLocaleString("en-IN", { month: "long", year: "numeric" })} (IST)
            </h2>
            <div className="flex gap-2">
              <button
                onClick={() => setCalendarMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => setCalendarMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-500 mb-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((cell, idx) => {
              const dayTasks = cell.dateStr
                ? tasks.filter((t) => getIstDateKey(t.due_date) === cell.dateStr)
                : [];
              return (
                <div
                  key={idx}
                  className={`min-h-24 rounded-xl border p-2 text-xs ${
                    cell.dayNum
                      ? "border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30"
                      : "border-transparent"
                  }`}
                >
                  {cell.dayNum && (
                    <>
                      <span className="font-bold text-slate-600 dark:text-slate-300">{cell.dayNum}</span>
                      <div className="mt-1 space-y-1">
                        {dayTasks.slice(0, 3).map((dt) => (
                          <button
                            key={dt.id}
                            onClick={() => {
                              setEditingTask(dt);
                              setModalOpen(true);
                            }}
                            className={`w-full text-left truncate px-1.5 py-0.5 rounded text-[10px] font-medium ${
                              dt.status === "Completed"
                                ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 line-through"
                                : dt.is_overdue
                                ? "bg-rose-500/20 text-rose-600 dark:text-rose-300"
                                : "bg-indigo-500/20 text-indigo-700 dark:text-indigo-300"
                            }`}
                          >
                            {dt.title}
                          </button>
                        ))}
                        {dayTasks.length > 3 && (
                          <p className="text-[10px] text-slate-400">+{dayTasks.length - 3} more</p>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <TaskModal
        open={modalOpen}
        task={editingTask}
        categories={categories}
        projects={projects}
        allTasks={tasks}
        onClose={() => setModalOpen(false)}
        onSaved={notifyMutated}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Task?"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Task"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
