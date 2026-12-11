import React, { useCallback, useEffect, useState } from "react";
import { FolderKanban, Plus, Trash2 } from "lucide-react";
import { taskService } from "../services/taskService";
import { Category, Project } from "../types";
import { useToast } from "../contexts/ToastContext";
import { extractErrorMessage } from "../services/api";

export const CategoriesPage: React.FC = () => {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [catName, setCatName] = useState("");
  const [catColor, setCatColor] = useState("#6366f1");
  const [projName, setProjName] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projColor, setProjColor] = useState("#0ea5e9");

  const load = useCallback(async () => {
    try {
      const [c, p] = await Promise.all([taskService.listCategories(), taskService.listProjects()]);
      setCategories(c);
      setProjects(p);
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      await taskService.createCategory({ name: catName.trim(), color: catColor });
      setCatName("");
      showToast("Category created.", "success");
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) return;
    try {
      await taskService.createProject({ name: projName.trim(), description: projDesc.trim(), color: projColor });
      setProjName("");
      setProjDesc("");
      showToast("Project created.", "success");
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
          <FolderKanban className="h-6 w-6 text-indigo-500" /> Categories & Projects
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Organize academic courses, assignments, personal goals, and work sprints.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Categories */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="text-base font-bold">Task Categories</h2>
          <form onSubmit={handleCreateCategory} className="flex gap-2">
            <input
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="New category name..."
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            />
            <input
              type="color"
              value={catColor}
              onChange={(e) => setCatColor(e.target.value)}
              className="h-10 w-11 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          </form>

          <div className="space-y-2">
            {categories.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-xl border border-slate-200/80 dark:border-slate-800 p-3"
              >
                <div className="flex items-center gap-2.5">
                  <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: c.color }} />
                  <span className="text-sm font-medium">{c.name}</span>
                </div>
                <button
                  onClick={async () => {
                    await taskService.deleteCategory(c.id);
                    showToast("Category removed.", "info");
                    load();
                  }}
                  className="text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Projects */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="text-base font-bold">Projects</h2>
          <form onSubmit={handleCreateProject} className="space-y-2.5">
            <div className="flex gap-2">
              <input
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                placeholder="Project name..."
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              />
              <input
                type="color"
                value={projColor}
                onChange={(e) => setProjColor(e.target.value)}
                className="h-10 w-11 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer"
              />
            </div>
            <div className="flex gap-2">
              <input
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
                placeholder="Short project description..."
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-cyan-600 text-white text-xs font-semibold hover:bg-cyan-500"
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {projects.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">No projects yet.</p>
            ) : (
              projects.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200/80 dark:border-slate-800 p-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: p.color }} />
                      <span className="text-sm font-semibold">{p.name}</span>
                    </div>
                    {p.description && <p className="text-xs text-slate-500 mt-0.5">{p.description}</p>}
                  </div>
                  <button
                    onClick={async () => {
                      await taskService.deleteProject(p.id);
                      showToast("Project removed.", "info");
                      load();
                    }}
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
