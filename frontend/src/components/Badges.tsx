import React from "react";
import { Priority, TaskStatus } from "../types";

const PRIORITY_STYLES: Record<Priority, string> = {
  Critical: "bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30",
  High: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  Medium: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
  Low: "bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30",
};

const STATUS_STYLES: Record<TaskStatus, string> = {
  "To Do": "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30",
  "In Progress": "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30",
  Completed: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  "On Hold": "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
};

export const PriorityBadge: React.FC<{ priority: Priority }> = ({ priority }) => (
  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${PRIORITY_STYLES[priority]}`}>
    {priority}
  </span>
);

export const StatusBadge: React.FC<{ status: TaskStatus }> = ({ status }) => (
  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${STATUS_STYLES[status]}`}>
    {status}
  </span>
);
