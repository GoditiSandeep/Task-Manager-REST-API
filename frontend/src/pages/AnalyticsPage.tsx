import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, BarChart3 } from "lucide-react";
import { taskService } from "../services/taskService";
import { ActivityItem, AnalyticsData } from "../types";
import { DashboardSkeleton } from "../components/Skeleton";
import { useToast } from "../contexts/ToastContext";
import { extractErrorMessage } from "../services/api";
import { formatIstDateTime } from "../utils/dateIst";

const PRIORITY_COLORS = ["#64748b", "#6366f1", "#f59e0b", "#ef4444"];
const STATUS_COLORS = ["#94a3b8", "#06b6d4", "#10b981", "#f59e0b"];

export const AnalyticsPage: React.FC = () => {
  const { showToast } = useToast();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([taskService.getAnalytics(), taskService.listActivity()])
      .then(([a, act]) => {
        setAnalytics(a);
        setActivities(act);
      })
      .catch((err) => showToast(extractErrorMessage(err), "error"))
      .finally(() => setLoading(false));
  }, [showToast]);

  if (loading || !analytics) return <DashboardSkeleton />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-indigo-500" /> Productivity Analytics & Activity History
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Real-time Recharts visualizations powered by your persisted SQLAlchemy records.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Completion */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="text-base font-bold mb-4">Weekly Task Completion Chart</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.weekly_completion}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="created" name="Created" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Productivity */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="text-base font-bold mb-4">Monthly Productivity Trend (4 Weeks)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.monthly_productivity}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="completed" name="Completed Tasks" stroke="#06b6d4" strokeWidth={3} dot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Task Status Chart */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="text-base font-bold mb-4">Task Status Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={analytics.status_distribution} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={82} paddingAngle={4}>
                  {analytics.status_distribution.map((entry, idx) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[idx % STATUS_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-4 text-xs">
            {analytics.status_distribution.map((s, idx) => (
              <span key={s.name} className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[idx % STATUS_COLORS.length] }} />
                {s.name}: <strong>{s.value}</strong>
              </span>
            ))}
          </div>
        </div>

        {/* Priority & Category */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="text-base font-bold mb-4">Priority Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.priority_distribution}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" name="Tasks" radius={[6, 6, 0, 0]}>
                  {analytics.priority_distribution.map((entry, idx) => (
                    <Cell key={entry.name} fill={PRIORITY_COLORS[idx % PRIORITY_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category Chart */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h2 className="text-base font-bold mb-4">Category Distribution (Total vs Completed)</h2>
        {analytics.category_distribution.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-8">No tasks categorized yet.</p>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.category_distribution}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" name="Total Tasks" fill="#6366f1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Full Activity History */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h2 className="text-base font-bold flex items-center gap-2 mb-4">
          <Activity className="h-4 w-4 text-indigo-500" /> Activity Audit History
        </h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {activities.map((a) => (
            <div key={a.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
              <div>
                <span className="inline-block px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px] mr-2">
                  {a.action}
                </span>
                <span className="font-medium text-slate-800 dark:text-slate-200">{a.details}</span>
              </div>
              <span className="text-slate-400 shrink-0">{formatIstDateTime(a.created_at)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
