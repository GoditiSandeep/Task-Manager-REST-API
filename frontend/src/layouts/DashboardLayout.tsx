import React, { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertOctagon,
  BarChart3,
  Bell,
  CalendarDays,
  CheckCheck,
  CheckCircle2,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  Moon,
  Plus,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { useToast } from "../contexts/ToastContext";
import { taskService } from "../services/taskService";
import { NotificationItem } from "../types";
import { formatIstDateTime, getIstClockString } from "../utils/dateIst";
import { t } from "../utils/i18n";

const SUPER_ADMIN_ROLE = "SUPER_ADMIN";

export const DashboardLayout: React.FC<{ onQuickCreateTask?: () => void }> = ({ onQuickCreateTask }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [istClock, setIstClock] = useState(getIstClockString());
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setIstClock(getIstClockString()), 1000);
    return () => clearInterval(timer);
  }, []);

  const loadNotifications = async () => {
    try {
      const res = await taskService.listNotifications();
      setNotifications(res.notifications);
      setUnreadCount(res.unread_count);
    } catch {
      // Ignore silent polling errors
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkRead = async (id: number) => {
    await taskService.markNotificationRead(id);
    loadNotifications();
  };

  const handleReadAll = async () => {
    await taskService.markAllNotificationsRead();
    loadNotifications();
    showToast("All notifications marked as read.", "success");
  };

  const handleLogout = async () => {
    await logout();
    showToast("Signed out safely.", "info");
    navigate("/login");
  };

  const lang = user?.preferred_language;

  const navItems = [
    { to: "/dashboard", label: t(lang, "dashboard"), icon: LayoutDashboard },
    { to: "/tasks", label: t(lang, "myTasks"), icon: ListTodo },
    { to: "/completed", label: t(lang, "completed"), icon: CheckCircle2 },
    { to: "/overdue", label: t(lang, "overdue"), icon: AlertOctagon },
    { to: "/planner", label: t(lang, "planner"), icon: CalendarDays },
    { to: "/analytics", label: t(lang, "analytics"), icon: BarChart3 },
    { to: "/ai-assistant", label: t(lang, "aiAssistant"), icon: Sparkles },
    { to: "/categories", label: t(lang, "categories"), icon: FolderKanban },
    { to: "/profile", label: t(lang, "profile"), icon: Settings },
    ...(user?.role === SUPER_ADMIN_ROLE
      ? [{ to: "/admin", label: "Admin Dashboard", icon: ShieldCheck }]
      : []),
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <Link to="/" className="flex items-center gap-3 px-5 py-5 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-400 flex items-center justify-center text-white font-extrabold shadow-md">
          TM
        </div>
        <div>
          <p className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
            TASK MANAGER
          </p>
          <p className="text-[11px] font-medium text-indigo-600 dark:text-cyan-400">REST API Platform</p>
        </div>
      </Link>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-gradient-to-r from-indigo-600/15 to-cyan-500/10 text-indigo-600 dark:text-cyan-300 border border-indigo-500/25 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white"
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200/80 dark:border-slate-800/80 space-y-3">
        <div className="rounded-xl bg-slate-100 dark:bg-slate-800/70 p-3">
          <div className="flex items-center gap-2.5">
            <div
              className="h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
              style={{ backgroundColor: user?.avatar_color || "#6366f1" }}
            >
              {user?.name?.charAt(0).toUpperCase() || "U"}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{user?.name}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>
          {user?.is_demo && (
            <span className="mt-2 inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300">
              Demo Sandbox Mode
            </span>
          )}
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          {t(lang, "logout")}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#090d16] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/90">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="relative w-64 max-w-[80vw] bg-white dark:bg-slate-900 h-full z-10 shadow-2xl"
            >
              <button
                onClick={() => setSidebarOpen(false)}
                className="absolute top-4 right-3 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
              <SidebarContent />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800/80 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{istClock}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {onQuickCreateTask && (
              <button
                onClick={onQuickCreateTask}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-sm hover:opacity-95 transition-opacity"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">{t(lang, "newTask")}</span>
              </button>
            )}

            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
            </button>

            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  if (!notifOpen) loadNotifications();
                }}
                className="relative p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden z-40"
                  >
                    <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                      <span className="text-sm font-semibold">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleReadAll}
                          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-cyan-400 hover:underline"
                        >
                          <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
                      {notifications.length === 0 ? (
                        <p className="p-5 text-center text-xs text-slate-400">No notifications yet.</p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => !n.is_read && handleMarkRead(n.id)}
                            className={`p-3.5 text-xs cursor-pointer transition-colors ${
                              n.is_read
                                ? "opacity-70 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                                : "bg-indigo-50/50 dark:bg-indigo-950/20 hover:bg-indigo-50 dark:hover:bg-indigo-950/35"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-800 dark:text-slate-100">{n.title}</span>
                              {!n.is_read && <span className="h-2 w-2 rounded-full bg-indigo-500 shrink-0" />}
                            </div>
                            <p className="mt-1 text-slate-600 dark:text-slate-400">{n.message}</p>
                            <p className="mt-1 text-[10px] text-slate-400">{formatIstDateTime(n.created_at)}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
