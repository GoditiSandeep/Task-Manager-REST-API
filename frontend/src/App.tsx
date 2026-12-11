import React, { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { ToastProvider } from "./contexts/ToastContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { TaskModal } from "./components/TaskModal";
import { DashboardLayout } from "./layouts/DashboardLayout";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { DashboardPage } from "./pages/DashboardPage";
import { TasksPage } from "./pages/TasksPage";
import { PlannerPage } from "./pages/PlannerPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { AiAssistantPage } from "./pages/AiAssistantPage";
import { CategoriesPage } from "./pages/CategoriesPage";
import { AdminDashboard } from "./pages/AdminDashboard";
import { AboutDeveloperPage } from "./pages/AboutDeveloperPage";
import { ProfilePage } from "./pages/ProfilePage";
import { taskService } from "./services/taskService";
import { Category, Project } from "./types";

const AuthenticatedAppRoutes: React.FC = () => {
  const { user } = useAuth();
  const [quickModalOpen, setQuickModalOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    if (!user) return;
    Promise.all([taskService.listCategories(), taskService.listProjects()])
      .then(([c, p]) => {
        setCategories(c);
        setProjects(p);
      })
      .catch(() => {});
  }, [user, refreshTick]);

  const bumpRefresh = () => setRefreshTick((n) => n + 1);

  return (
    <>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route
          element={
            <ProtectedRoute>
              <DashboardLayout onQuickCreateTask={() => setQuickModalOpen(true)} />
            </ProtectedRoute>
          }
        >
          <Route
            path="/dashboard"
            element={<DashboardPage refreshTrigger={refreshTick} onOpenNewTask={() => setQuickModalOpen(true)} />}
          />
          <Route
            path="/tasks"
            element={<TasksPage presetFilter="all" externalRefresh={refreshTick} onTasksMutated={bumpRefresh} />}
          />
          <Route
            path="/completed"
            element={<TasksPage presetFilter="completed" externalRefresh={refreshTick} onTasksMutated={bumpRefresh} />}
          />
          <Route
            path="/overdue"
            element={<TasksPage presetFilter="overdue" externalRefresh={refreshTick} onTasksMutated={bumpRefresh} />}
          />
          <Route path="/planner" element={<PlannerPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/ai-assistant" element={<AiAssistantPage onTasksImported={bumpRefresh} />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="/about-developer" element={<AboutDeveloperPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <TaskModal
        open={quickModalOpen}
        task={null}
        categories={categories}
        projects={projects}
        onClose={() => setQuickModalOpen(false)}
        onSaved={bumpRefresh}
      />
    </>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <AuthenticatedAppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
