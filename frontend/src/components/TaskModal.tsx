import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Calendar, CheckSquare, Clock, MessageSquare, Plus, Repeat, Sparkles, Tag as TagIcon, Trash2, X } from "lucide-react";
import { Category, Priority, Project, RecurrencePattern, Task, TaskComment, TaskStatus } from "../types";
import { taskService } from "../services/taskService";
import { useToast } from "../contexts/ToastContext";
import { extractErrorMessage } from "../services/api";
import { formatIstDateTime, fromDatetimeLocalIstToIso, toDatetimeLocalValue } from "../utils/dateIst";

interface TaskModalProps {
  open: boolean;
  task: Task | null;
  categories: Category[];
  projects: Project[];
  allTasks?: Task[];
  onClose: () => void;
  onSaved: () => void;
}

const PRIORITIES: Priority[] = ["Low", "Medium", "High", "Critical"];
const STATUSES: TaskStatus[] = ["To Do", "In Progress", "Completed", "On Hold"];
const RECURRENCES: { value: RecurrencePattern; label: string }[] = [
  { value: "none", label: "One-time" },
  { value: "daily", label: "Daily" },
  { value: "weekdays", label: "Weekdays (Mon–Fri)" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

export const TaskModal: React.FC<TaskModalProps> = ({
  open,
  task,
  categories,
  projects,
  allTasks = [],
  onClose,
  onSaved,
}) => {
  const { showToast } = useToast();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [projectId, setProjectId] = useState<string>("");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [status, setStatus] = useState<TaskStatus>("To Do");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>(45);
  const [actualMinutes, setActualMinutes] = useState<number>(0);
  const [recurrencePattern, setRecurrencePattern] = useState<RecurrencePattern>("none");
  const [tagsText, setTagsText] = useState("");
  const [draftSubtasks, setDraftSubtasks] = useState<{ title: string; is_completed: boolean }[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [dependencyIds, setDependencyIds] = useState<number[]>([]);
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [commentInput, setCommentInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [breakingDown, setBreakingDown] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (task) {
      setTitle(task.title);
      setDescription(task.description || "");
      setCategoryId(task.category_id ? String(task.category_id) : "");
      setProjectId(task.project_id ? String(task.project_id) : "");
      setPriority(task.priority);
      setStatus(task.status);
      setStartDate(toDatetimeLocalValue(task.start_date));
      setDueDate(toDatetimeLocalValue(task.due_date));
      setEstimatedMinutes(task.estimated_minutes ?? 45);
      setActualMinutes(task.actual_minutes ?? 0);
      setRecurrencePattern(task.recurrence_pattern || "none");
      setTagsText(task.tags.map((t) => t.name).join(", "));
      setDependencyIds(task.dependency_ids || []);
      taskService.listComments(task.id).then(setComments).catch(() => setComments([]));
    } else {
      setTitle("");
      setDescription("");
      setCategoryId(categories[0] ? String(categories[0].id) : "");
      setProjectId("");
      setPriority("Medium");
      setStatus("To Do");
      setStartDate("");
      setDueDate("");
      setEstimatedMinutes(45);
      setActualMinutes(0);
      setRecurrencePattern("none");
      setTagsText("");
      setDraftSubtasks([]);
      setDependencyIds([]);
      setComments([]);
    }
    setNewSubtaskTitle("");
    setCommentInput("");
  }, [open, task, categories]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast("Task title is required.", "error");
      return;
    }
    setSaving(true);
    try {
      const tags = tagsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        title: title.trim(),
        description: description.trim(),
        category_id: categoryId ? Number(categoryId) : null,
        project_id: projectId ? Number(projectId) : null,
        priority,
        status,
        start_date: fromDatetimeLocalIstToIso(startDate),
        due_date: fromDatetimeLocalIstToIso(dueDate),
        estimated_minutes: Number(estimatedMinutes) || 30,
        actual_minutes: Number(actualMinutes) || 0,
        is_recurring: recurrencePattern !== "none",
        recurrence_pattern: recurrencePattern,
        tags,
        dependency_ids: dependencyIds,
      };

      if (task) {
        await taskService.update(task.id, payload);
        showToast("Task updated.", "success");
      } else {
        await taskService.create({ ...payload, subtasks: draftSubtasks });
        showToast("Task created.", "success");
      }
      onSaved();
      onClose();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleAiBreakdown = async () => {
    if (!title.trim()) {
      showToast("Enter a task title first for AI breakdown.", "info");
      return;
    }
    setBreakingDown(true);
    try {
      const res = await taskService.aiBreakdown(title, description);
      if (task) {
        for (const subTitle of res.subtasks) {
          await taskService.addSubtask(task.id, subTitle);
        }
        onSaved();
      } else {
        setDraftSubtasks((prev) => [...prev, ...res.subtasks.map((s) => ({ title: s, is_completed: false }))]);
      }
      showToast(`Added ${res.subtasks.length} suggested subtasks (${res.mode} mode).`, "success");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setBreakingDown(false);
    }
  };

  const handleAddSubtask = async () => {
    if (!newSubtaskTitle.trim()) return;
    if (task) {
      try {
        await taskService.addSubtask(task.id, newSubtaskTitle.trim());
        setNewSubtaskTitle("");
        onSaved();
      } catch (err) {
        showToast(extractErrorMessage(err), "error");
      }
    } else {
      setDraftSubtasks((prev) => [...prev, { title: newSubtaskTitle.trim(), is_completed: false }]);
      setNewSubtaskTitle("");
    }
  };

  const handleToggleExistingSubtask = async (subId: number, current: boolean) => {
    if (!task) return;
    try {
      await taskService.toggleSubtask(task.id, subId, !current);
      onSaved();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleDeleteExistingSubtask = async (subId: number) => {
    if (!task) return;
    try {
      await taskService.deleteSubtask(task.id, subId);
      onSaved();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleAddComment = async () => {
    if (!task || !commentInput.trim()) return;
    try {
      const created = await taskService.addComment(task.id, commentInput.trim());
      setComments((prev) => [created, ...prev]);
      setCommentInput("");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden my-8"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {task ? "Edit Task" : "Create New Task"}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">All schedules use Indian Standard Time (IST)</p>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Task Title *
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Revise Operating Systems Deadlock Algorithms"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add context, links, or study checklist..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as Priority)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Category</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Project</label>
                  <select
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="">No project</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    <Calendar className="h-3.5 w-3.5" /> Start Date (IST)
                  </label>
                  <input
                    type="datetime-local"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    <Calendar className="h-3.5 w-3.5" /> Due Date (IST)
                  </label>
                  <input
                    type="datetime-local"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    <Clock className="h-3.5 w-3.5" /> Est. Minutes
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10080}
                    value={estimatedMinutes}
                    onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    <Clock className="h-3.5 w-3.5" /> Actual Minutes
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10080}
                    value={actualMinutes}
                    onChange={(e) => setActualMinutes(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    <Repeat className="h-3.5 w-3.5" /> Recurrence
                  </label>
                  <select
                    value={recurrencePattern}
                    onChange={(e) => setRecurrencePattern(e.target.value as RecurrencePattern)}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    {RECURRENCES.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    <TagIcon className="h-3.5 w-3.5" /> Tags (comma separated)
                  </label>
                  <input
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="DBMS, Urgent, Semester6"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                {allTasks.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Depends On (Optional)
                    </label>
                    <select
                      value={dependencyIds[0] ? String(dependencyIds[0]) : ""}
                      onChange={(e) => setDependencyIds(e.target.value ? [Number(e.target.value)] : [])}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-white"
                    >
                      <option value="">None</option>
                      {allTasks
                        .filter((t) => !task || t.id !== task.id)
                        .map((t) => (
                          <option key={t.id} value={t.id}>{t.title}</option>
                        ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Subtasks */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/70 dark:bg-slate-800/30">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    <CheckSquare className="h-4 w-4 text-indigo-500" /> Subtasks Checklist
                  </span>
                  <button
                    type="button"
                    disabled={breakingDown}
                    onClick={handleAiBreakdown}
                    className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/25 disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {breakingDown ? "Breaking down..." : "AI Breakdown"}
                  </button>
                </div>

                <div className="space-y-2">
                  {task
                    ? task.subtasks.map((sub) => (
                        <div key={sub.id} className="flex items-center justify-between gap-2 text-sm">
                          <label className="flex items-center gap-2 cursor-pointer flex-1">
                            <input
                              type="checkbox"
                              checked={sub.is_completed}
                              onChange={() => handleToggleExistingSubtask(sub.id, sub.is_completed)}
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <span className={sub.is_completed ? "line-through text-slate-400" : "text-slate-700 dark:text-slate-200"}>
                              {sub.title}
                            </span>
                          </label>
                          <button
                            type="button"
                            onClick={() => handleDeleteExistingSubtask(sub.id)}
                            className="text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))
                    : draftSubtasks.map((sub, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-2 text-sm">
                          <span className="text-slate-700 dark:text-slate-200">• {sub.title}</span>
                          <button
                            type="button"
                            onClick={() => setDraftSubtasks((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                </div>

                <div className="flex gap-2">
                  <input
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddSubtask();
                      }
                    }}
                    placeholder="Add a subtask..."
                    className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleAddSubtask}
                    className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-xs font-medium"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Comments for existing tasks */}
              {task && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    <MessageSquare className="h-4 w-4 text-cyan-500" /> Progress Notes ({comments.length})
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={commentInput}
                      onChange={(e) => setCommentInput(e.target.value)}
                      placeholder="Write a quick progress note..."
                      className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleAddComment}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-500"
                    >
                      Post
                    </button>
                  </div>
                  {comments.length > 0 && (
                    <div className="space-y-2 max-h-32 overflow-y-auto">
                      {comments.map((c) => (
                        <div key={c.id} className="text-xs rounded-lg bg-slate-50 dark:bg-slate-800/60 p-2.5">
                          <div className="flex justify-between text-slate-400 mb-0.5">
                            <span className="font-medium text-slate-700 dark:text-slate-200">{c.author_name}</span>
                            <span>{formatIstDateTime(c.created_at)}</span>
                          </div>
                          <p className="text-slate-600 dark:text-slate-300">{c.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-md hover:opacity-95 disabled:opacity-50"
                >
                  {saving ? "Saving..." : task ? "Save Changes" : "Create Task"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
