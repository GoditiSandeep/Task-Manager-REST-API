import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  ListTodo,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { extractErrorMessage } from "../services/api";
import { taskService } from "../services/taskService";
import { AnalyticsData, DashboardStats } from "../types";
import { formatIstDate, formatIstDateTime } from "../utils/dateIst";
import { t } from "../utils/i18n";
import { PriorityBadge } from "../components/Badges";
import { DashboardSkeleton } from "../components/Skeleton";

const PIE_COLORS = ["#64748b", "#6366f1", "#f59e0b", "#ef4444"];

export const DashboardPage: React.FC<{ refreshTrigger?: number; onOpenNewTask?: () => void }> = ({
  refreshTrigger = 0,
  onOpenNewTask,
}) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([taskService.getDashboardStats(), taskService.getAnalytics()])
      .then(([s, a]) => {
        if (!active) return;
        setStats(s);
        setAnalytics(a);
      })
      .catch((err) => {
        if (active) showToast(extractErrorMessage(err), "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTrigger, showToast]);

  if (loading || !stats || !analytics) {
    return <DashboardSkeleton />;
  }

  const lang = user?.preferred_language;
  const dailyPct = Math.min(100, Math.round((stats.daily_completed / Math.max(1, stats.daily_goal)) * 100));

  const kpiCards = [
    {
      label: t(lang, "totalTasks"),
      value: stats.total_tasks,
      sub: `${stats.in_progress_tasks} in progress`,
      icon: ListTodo,
      accent: "from-indigo-600 to-cyan-500",
    },
    {
      label: t(lang, "completionRate"),
      value: `${stats.completion_percentage}%`,
      sub: `${stats.completed_tasks} completed`,
      icon: CheckCircle2,
      accent: "from-emerald-500 to-teal-400",
    },
    {
      label: t(lang, "productivityScore"),
      value: `${stats.productivity_score}/100`,
      sub: `${stats.weekly_completed} done this week`,
      icon: Flame,
      accent: "from-amber-500 to-orange-500",
    },
    {
      label: t(lang, "overdueTasks"),
      value: stats.overdue_tasks,
      sub: `${stats.pending_tasks} total pending`,
      icon: AlertTriangle,
      accent: stats.overdue_tasks > 0 ? "from-rose-600 to-pink-500" : "from-slate-500 to-slate-400",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Namaste, {user?.name?.split(" ")[0]} 👋
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Here is your live task pulse and productivity metrics in IST.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {onOpenNewTask && (
            <button
              onClick={onOpenNewTask}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-md hover:opacity-95"
            >
              + Create Task
            </button>
          )}
          <Link
            to="/tasks"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Open Board <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {card.label}
                </p>
                <div className={`h-9 w-9 rounded-xl bg-gradient-to-tr ${card.accent} text-white flex items-center justify-center shadow-sm`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-extrabold">{card.value}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{card.sub}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Daily Goal & Priority Suggestions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Target className="h-4 w-4 text-indigo-500" /> Daily Goal Progress
            </h2>
            <span className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
              {stats.daily_completed} / {stats.daily_goal} tasks
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${dailyPct}%` }}
              transition={{ duration: 0.7 }}
              className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-cyan-400"
            />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5">
              <p className="text-[11px] text-slate-500">Today</p>
              <p className="text-base font-bold">{stats.daily_completed}</p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5">
              <p className="text-[11px] text-slate-500">This Week</p>
              <p className="text-base font-bold">{stats.weekly_completed}</p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5">
              <p className="text-[11px] text-slate-500">30 Days</p>
              <p className="text-base font-bold">{stats.monthly_completed}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-500" /> Smart Priority Focus
            </h2>
            <Link to="/ai-assistant" className="text-xs font-semibold text-indigo-600 dark:text-cyan-400 hover:underline">
              Open AI Assistant →
            </Link>
          </div>
          {analytics.priority_suggestions.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              All caught up! Add a new goal or task to get priority recommendations.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {analytics.priority_suggestions.map((item) => (
                <div
                  key={item.task_id}
                  className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold line-clamp-1">{item.title}</p>
                    <PriorityBadge priority={item.priority} />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{item.reason}</span>
                    <span>{formatIstDate(item.due_date)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <h2 className="text-base font-bold mb-4">Weekly Task Activity (IST)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.weekly_completion}>
                <defs>
                  <linearGradient id="compGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="completed" name="Completed" stroke="#6366f1" fill="url(#compGrad)" strokeWidth={2.5} />
                <Area type="monotone" dataKey="created" name="Created" stroke="#06b6d4" fillOpacity={0} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <h2 className="text-base font-bold mb-4">Priority Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.priority_distribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={4}
                >
                  {analytics.priority_distribution.map((entry, index) => (
                    <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-3 text-xs">
            {analytics.priority_distribution.map((entry, idx) => (
              <span key={entry.name} className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                {entry.name}: <strong>{entry.value}</strong>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Category Distribution + Upcoming Deadlines + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <h2 className="text-base font-bold mb-4">Category Breakdown</h2>
          {analytics.category_distribution.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No categorized tasks yet.</p>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.category_distribution} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" name="Tasks" radius={[0, 6, 6, 0]}>
                    {analytics.category_distribution.map((entry) => (
                      <Cell key={entry.name} fill={entry.color || "#6366f1"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <h2 className="text-base font-bold mb-4 flex items-center gap-2">
            <Clock className="h-4 w-4 text-cyan-500" /> Upcoming Deadlines (7d)
          </h2>
          {stats.upcoming_deadlines.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No deadlines in the next 7 days.</p>
          ) : (
            <div className="space-y-2.5">
              {stats.upcoming_deadlines.map((task) => (
                <div key={task.id} className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{task.title}</p>
                    <p className="text-xs text-slate-500">{formatIstDateTime(task.due_date)}</p>
                  </div>
                  <PriorityBadge priority={task.priority} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <h2 className="text-base font-bold mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-indigo-500" /> Recent Activity
          </h2>
          {stats.recent_activity.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No activity logged yet.</p>
          ) : (
            <div className="space-y-3">
              {stats.recent_activity.map((act) => (
                <div key={act.id} className="text-xs border-l-2 border-indigo-500/40 pl-3 py-0.5">
                  <p className="text-slate-800 dark:text-slate-200 font-medium">{act.details}</p>
                  <p className="text-slate-400 mt-0.5">{formatIstDateTime(act.created_at)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
