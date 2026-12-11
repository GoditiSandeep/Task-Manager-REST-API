import React, { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ListTodo,
  ShieldCheck,
  Users,
  TrendingUp,
} from "lucide-react";
import { api, extractErrorMessage } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { User, Task } from "../types";
import { formatIstDateTime } from "../utils/dateIst";
import { DashboardSkeleton } from "../components/Skeleton";

const SUPER_ADMIN_ROLE = "SUPER_ADMIN";

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const isSuperAdmin = user?.role === SUPER_ADMIN_ROLE;

  useEffect(() => {
    if (!isSuperAdmin) {
      showToast("Admin access required.", "error");
      setLoading(false);
      return;
    }
    const loadAdminData = async () => {
      setLoading(true);
      try {
        const [statsRes, usersRes, tasksRes] = await Promise.all([
          api.get("/admin/stats"),
          api.get("/admin/users"),
          api.get("/admin/tasks"),
        ]);
        setStats(statsRes.data.data);
        setUsers(usersRes.data.data.users);
        setAllTasks(tasksRes.data.data.tasks);
      } catch (err) {
        showToast(extractErrorMessage(err), "error");
      } finally {
        setLoading(false);
      }
    };
    loadAdminData();
  }, [isSuperAdmin, showToast]);

  if (loading) return <DashboardSkeleton />;

  if (!isSuperAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#090d16]">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm text-center">
          <ShieldCheck className="h-12 w-12 text-rose-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Admin Access Required</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-2">
            You do not have SUPER_ADMIN privileges to access the admin dashboard.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Admin Dashboard</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          System-wide oversight for SUPER_ADMIN: {user?.name}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Total Users", value: stats?.total_users, icon: Users, accent: "from-indigo-600 to-cyan-500" },
          { label: "Total Tasks", value: stats?.total_tasks, icon: ListTodo, accent: "from-emerald-500 to-teal-400" },
          { label: "Completed", value: stats?.completed_tasks, icon: CheckCircle2, accent: "from-green-500 to-emerald-400" },
          { label: "Pending", value: stats?.pending_tasks, icon: Clock, accent: "from-amber-500 to-orange-500" },
          { label: "Overdue", value: stats?.overdue_tasks, icon: AlertTriangle, accent: "from-rose-600 to-pink-500" },
        ].map((card, idx) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {card.label}
              </p>
              <div className={`h-9 w-9 rounded-xl bg-gradient-to-tr ${card.accent} text-white flex items-center justify-center shadow-sm`}>
                <card.icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-extrabold">{card.value}</p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Users Management */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <h2 className="text-base font-bold mb-4 flex items-center gap-2">
            <Users className="h-4 w-4 text-indigo-500" /> User Management ({users.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="pb-2 text-left text-xs font-semibold text-slate-500">Name</th>
                  <th className="pb-2 text-left text-xs font-semibold text-slate-500">Username</th>
                  <th className="pb-2 text-left text-xs font-semibold text-slate-500">Email</th>
                  <th className="pb-2 text-left text-xs font-semibold text-slate-500">Phone</th>
                  <th className="pb-2 text-left text-xs font-semibold text-slate-500">Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-slate-100 dark:border-slate-800/50">
                    <td className="py-3 text-slate-700 dark:text-slate-300">{u.name}</td>
                    <td className="py-3 text-slate-700 dark:text-slate-300">{u.username || "—"}</td>
                    <td className="py-3 text-slate-700 dark:text-slate-300">{u.email}</td>
                    <td className="py-3 text-slate-700 dark:text-slate-300">{u.phone || "—"}</td>
                    <td className="py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
                          u.role === SUPER_ADMIN_ROLE
                            ? "bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30"
                            : "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* All Tasks Overview */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <h2 className="text-base font-bold mb-4 flex items-center gap-2">
            <ListTodo className="h-4 w-4 text-cyan-500" /> All System Tasks ({allTasks.length})
          </h2>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {allTasks.slice(0, 10).map((t) => (
              <div key={t.id} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800/50">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate text-slate-700 dark:text-slate-300">{t.title}</p>
                  <p className="text-xs text-slate-500 truncate">{t.description || "No description"}</p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className={`px-2 py-0.5 rounded text-${
                      t.priority === "Critical"
                        ? "rose-600"
                        : t.priority === "High"
                        ? "amber-600"
                        : t.priority === "Medium"
                        ? "indigo-600"
                        : "slate-500"
                    } font-medium`}
                  >
                    {t.priority}
                  </span>
                  <span className="text-slate-500">{formatIstDateTime(t.due_date)}</span>
                </div>
              </div>
            ))}
            {allTasks.length === 0 && (
              <p className="text-sm text-slate-500 py-8 text-center">No tasks in the system.</p>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
        <h2 className="text-base font-bold mb-4 flex items-center gap-2">
          <Activity className="h-4 w-4 text-indigo-500" /> Recent System Activity
        </h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {stats?.recent_activity?.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No recent activity.</p>
          ) : (
            stats.recent_activity.map((act: any) => (
              <div key={act.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                <div>
                  <span className="inline-block px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px] mr-2">
                    {act.action}
                  </span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">{act.details}</span>
                </div>
                <span className="text-slate-400 shrink-0">{formatIstDateTime(act.created_at)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};