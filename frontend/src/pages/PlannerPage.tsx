import React, { useEffect, useState } from "react";
import { CalendarDays, CheckCircle2, Clock, Flame, Repeat, Target } from "lucide-react";
import { taskService } from "../services/taskService";
import { DashboardStats, Task } from "../types";
import { formatIstDate, getIstDateKey } from "../utils/dateIst";
import { PriorityBadge, StatusBadge } from "../components/Badges";
import { DashboardSkeleton } from "../components/Skeleton";
import { useToast } from "../contexts/ToastContext";
import { extractErrorMessage } from "../services/api";

export const PlannerPage: React.FC = () => {
  const { showToast } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([taskService.list({ per_page: 100 }), taskService.getDashboardStats()])
      .then(([res, st]) => {
        setTasks(res.tasks);
        setStats(st);
      })
      .catch((err) => showToast(extractErrorMessage(err), "error"))
      .finally(() => setLoading(false));
  }, [showToast]);

  if (loading || !stats) return <DashboardSkeleton />;

  const todayKey = getIstDateKey(new Date().toISOString());
  const weekEnd = new Date(Date.now() + 7 * 86400000);
  const monthEnd = new Date(Date.now() + 30 * 86400000);

  const todayTasks = tasks.filter((t) => getIstDateKey(t.due_date) === todayKey || (t.is_overdue && t.status !== "Completed"));
  const weekTasks = tasks.filter((t) => t.due_date && new Date(t.due_date) <= weekEnd && t.status !== "Completed");
  const monthTasks = tasks.filter((t) => t.due_date && new Date(t.due_date) <= monthEnd);
  const recurringTasks = tasks.filter((t) => t.is_recurring);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Smart Productivity Planner & Reports (IST)</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Daily, weekly, and monthly overview with recurring schedules and productivity scoring.
        </p>
      </div>

      {/* Productivity Reports Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-cyan-400">
            <Target className="h-4 w-4" /> Daily Activity Report
          </div>
          <p className="mt-3 text-3xl font-extrabold">
            {stats.daily_completed} / {stats.daily_goal}
          </p>
          <p className="mt-1 text-xs text-slate-500">Tasks completed today in IST vs daily target</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            <Flame className="h-4 w-4" /> Weekly Productivity Report
          </div>
          <p className="mt-3 text-3xl font-extrabold">{stats.weekly_completed} tasks</p>
          <p className="mt-1 text-xs text-slate-500">Completed in the rolling 7-day IST window</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            <CalendarDays className="h-4 w-4" /> Monthly Overview
          </div>
          <p className="mt-3 text-3xl font-extrabold">{stats.monthly_completed} tasks</p>
          <p className="mt-1 text-xs text-slate-500">Completed over last 30 days • Score {stats.productivity_score}/100</p>
        </div>
      </div>

      {/* Daily + Weekly + Recurring */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="text-base font-bold flex items-center gap-2 mb-4">
            <Clock className="h-4 w-4 text-indigo-500" /> Today’s Action Queue ({todayTasks.length})
          </h2>
          {todayTasks.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No urgent tasks scheduled for today.</p>
          ) : (
            <div className="space-y-3">
              {todayTasks.map((t) => (
                <div key={t.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{t.title}</p>
                    <p className="text-xs text-slate-500">
                      {t.estimated_minutes ? `${t.estimated_minutes}m est.` : "Flexible"} • {formatIstDate(t.due_date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={t.priority} />
                    <StatusBadge status={t.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="text-base font-bold flex items-center gap-2 mb-4">
            <CalendarDays className="h-4 w-4 text-cyan-500" /> 7-Day Weekly Planner ({weekTasks.length})
          </h2>
          {weekTasks.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">Your upcoming 7-day queue is clear.</p>
          ) : (
            <div className="space-y-3">
              {weekTasks.slice(0, 8).map((t) => (
                <div key={t.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{t.title}</p>
                    <p className="text-xs text-slate-500">Due {formatIstDate(t.due_date)}</p>
                  </div>
                  <PriorityBadge priority={t.priority} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recurring Schedules & 30-day Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="text-base font-bold flex items-center gap-2 mb-4">
            <Repeat className="h-4 w-4 text-emerald-500" /> Recurring Routines ({recurringTasks.length})
          </h2>
          {recurringTasks.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No recurring tasks configured yet.</p>
          ) : (
            <div className="space-y-2.5">
              {recurringTasks.map((t) => (
                <div key={t.id} className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 flex items-center justify-between">
                  <span className="text-sm font-medium">{t.title}</span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 capitalize">
                    {t.recurrence_pattern}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="text-base font-bold flex items-center gap-2 mb-4">
            <CheckCircle2 className="h-4 w-4 text-indigo-500" /> 30-Day Monthly Horizon ({monthTasks.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            Summary of tasks scheduled within the next 30 days in IST.
          </p>
          <div className="space-y-2">
            {monthTasks.slice(0, 6).map((t) => (
              <div key={t.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="font-medium truncate pr-2">{t.title}</span>
                <span className="text-slate-500 shrink-0">{formatIstDate(t.due_date)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
