import React from "react";
import { Mail, Phone, Github, Globe, Code2, User as UserIcon } from "lucide-react";

export const AboutDeveloperPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-tr from-indigo-600 to-cyan-500 mx-auto mb-6 shadow-lg shadow-indigo-500/30">
          <UserIcon className="h-10 w-10 text-white" />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Godithi Kiran Sri Sai Sandeep
        </h1>
        <h2 className="text-xl font-semibold text-indigo-600 dark:text-cyan-400 mt-2">
          Full Stack Developer
        </h2>
        <p className="text-slate-500 dark:text-slate-400 mt-4">
          Python | Flask | React | TypeScript | PostgreSQL
        </p>
      </div>

      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Globe className="h-5 w-5 text-indigo-500" /> Contact Information
        </h3>
        <div className="space-y-4">
          <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
            <Mail className="h-5 w-5 text-indigo-500 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Email</p>
              <a
                href="mailto:goditisandeep@gmail.com"
                className="text-sm font-medium text-indigo-600 dark:text-cyan-400 hover:underline"
              >
                goditisandeep@gmail.com
              </a>
            </div>
          </div>
          <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
            <Phone className="h-5 w-5 text-indigo-500 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">Contact</p>
              <a
                href="tel:8247336510"
                className="text-sm font-medium text-indigo-600 dark:text-cyan-400 hover:underline"
              >
                8247336510
              </a>
            </div>
          </div>
          <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
            <Github className="h-5 w-5 text-indigo-500 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">GitHub</p>
              <a
                href="https://github.com/GoditiSandeep"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-indigo-600 dark:text-cyan-400 hover:underline"
              >
                https://github.com/GoditiSandeep
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Code2 className="h-5 w-5 text-indigo-500" /> Tech Stack
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {["Python", "Flask", "React", "TypeScript", "PostgreSQL", "JWT", "Tailwind CSS", "Vite"].map((tech) => (
            <div key={tech} className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-center">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">{tech}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="text-center py-8">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Designed & Developed by <strong>Godithi Kiran Sri Sai Sandeep</strong>
        </p>
      </div>
    </div>
  );
};