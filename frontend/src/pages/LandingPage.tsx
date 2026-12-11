import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock,
  Github,
  Kanban,
  Layers,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Zap,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { useToast } from "../contexts/ToastContext";
import { extractErrorMessage } from "../services/api";

export const LandingPage: React.FC = () => {
  const { user, launchDemoSandbox } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [launchingDemo, setLaunchingDemo] = useState(false);

  const handleDemo = async () => {
    setLaunchingDemo(true);
    try {
      await launchDemoSandbox();
      showToast("Demo sandbox workspace ready!", "success");
      navigate("/dashboard");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setLaunchingDemo(false);
    }
  };

  const features = [
    {
      icon: Kanban,
      title: "List, Kanban & Calendar Views",
      desc: "Switch effortlessly between structured tables, drag-and-drop Kanban columns, and an IST due-date calendar.",
    },
    {
      icon: Sparkles,
      title: "AI Productivity Assistant",
      desc: "Break large goals like 15-day semester exam prep into prioritized subtasks and realistic timelines.",
    },
    {
      icon: BarChart3,
      title: "Live Recharts Analytics",
      desc: "Track weekly task velocity, category focus, priority balance, and your real-time Productivity Score.",
    },
    {
      icon: ShieldCheck,
      title: "JWT Security & User Isolation",
      desc: "Password hashing, refresh token rotation, token revocation on logout, and strict per-user data isolation.",
    },
    {
      icon: Clock,
      title: "Built for IST (Asia/Kolkata)",
      desc: "Native Indian Standard Time scheduling, recurring habits, overdue alerts, and English/Telugu/Hindi UI.",
    },
    {
      icon: Layers,
      title: "REST API + OpenAPI Swagger",
      desc: "Clean Flask + SQLAlchemy architecture with full Swagger docs and a ready-to-run Postman collection.",
    },
  ];

  const steps = [
    {
      num: "01",
      title: "Create or Launch Sandbox",
      desc: "Register securely in seconds or launch an isolated Demo Sandbox preloaded with realistic tasks.",
    },
    {
      num: "02",
      title: "Organize & Prioritize",
      desc: "Tag tasks, add subtasks, configure daily/weekly recurrence, and drag items across Kanban stages.",
    },
    {
      num: "03",
      title: "Analyze & Improve",
      desc: "Monitor completion trends, clear overdue blockers, and review daily/weekly productivity reports.",
    },
  ];

  const benefits = [
    { group: "College Students", text: "Plan semester exam prep, lab records, and assignment deadlines without missing a submission." },
    { group: "Working Professionals", text: "Manage deep-work blocks, sprint deliverables, and recurring standup checklists in IST." },
    { group: "Freelancers & Startups", text: "Separate client projects, track estimated vs actual minutes, and ship milestones predictably." },
    { group: "Job Seekers", text: "Structure DSA practice, portfolio builds, and interview schedules with daily goal tracking." },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090d16] text-slate-900 dark:text-slate-100">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#090d16]/85 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-400 flex items-center justify-center text-white font-extrabold shadow-md">
              TM
            </div>
            <span className="font-extrabold tracking-tight text-sm sm:text-base">TASK MANAGER REST API</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors">How it Works</a>
            <a href="#benefits" className="hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors">Who It’s For</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
            </button>
            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-md hover:opacity-95"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-md hover:opacity-95"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="pointer-events-none absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl">
          <div className="relative left-1/2 -translate-x-1/2 h-80 w-[44rem] bg-gradient-to-tr from-indigo-500/30 via-cyan-400/20 to-emerald-400/20 rounded-full" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-cyan-300 text-xs font-semibold mb-6"
          >
            <Zap className="h-3.5 w-3.5" />
            Flask + PostgreSQL + JWT + React TypeScript • IST Ready
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
            className="text-4xl sm:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight"
          >
            Master Your Schedule with{" "}
            <span className="bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 bg-clip-text text-transparent">
              TASK MANAGER REST API
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12 }}
            className="mt-6 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto"
          >
            A centralized full-stack productivity platform built for students, engineers, freelancers, and teams across India—combining secure REST APIs, Kanban workflows, analytics, and AI-assisted planning.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.18 }}
            className="mt-9 flex flex-wrap items-center justify-center gap-4"
          >
            <Link
              to={user ? "/dashboard" : "/register"}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-semibold bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-lg shadow-indigo-500/25 hover:opacity-95 transition-all"
            >
              {user ? "Go to Workspace" : "Create Free Account"}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              onClick={handleDemo}
              disabled={launchingDemo}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 text-indigo-500" />
              {launchingDemo ? "Launching Sandbox..." : "Launch Instant Demo"}
            </button>
          </motion.div>

          {/* Productivity Metrics Preview Strip */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.25 }}
            className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-4xl mx-auto"
          >
            {[
              { label: "Task Views", value: "List • Kanban • Cal" },
              { label: "Timezone Standard", value: "IST (UTC+05:30)" },
              { label: "Security Model", value: "JWT + Blocklist" },
              { label: "Language Support", value: "EN • తెలుగు • हिन्दी" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 p-4 backdrop-blur-sm shadow-sm"
              >
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{stat.label}</p>
                <p className="mt-1 text-base sm:text-lg font-bold text-slate-900 dark:text-white">{stat.value}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Feature Showcase */}
      <section id="features" className="py-20 border-t border-slate-200/70 dark:border-slate-800/70 bg-white/60 dark:bg-slate-900/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-extrabold tracking-tight">Engineered for Real-World Productivity</h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Every dashboard metric, chart, and reminder is powered by real persisted database queries.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, idx) => {
              const Icon = f.icon;
              return (
                <motion.div
                  key={f.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.05 }}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 hover:border-indigo-500/40 transition-colors shadow-sm"
                >
                  <div className="h-11 w-11 rounded-xl bg-gradient-to-tr from-indigo-600/15 to-cyan-500/15 text-indigo-600 dark:text-cyan-400 flex items-center justify-center mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-bold">{f.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{f.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-extrabold tracking-tight">How It Works</h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400">
              From raw goals to completed milestones in three clean steps.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((s) => (
              <div
                key={s.num}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 relative"
              >
                <span className="text-4xl font-extrabold bg-gradient-to-r from-indigo-500 to-cyan-400 bg-clip-text text-transparent">
                  {s.num}
                </span>
                <h3 className="mt-3 text-lg font-bold">{s.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section id="benefits" className="py-20 border-t border-slate-200/70 dark:border-slate-800/70 bg-white/60 dark:bg-slate-900/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-extrabold tracking-tight">Designed for Users Across India</h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Tailored workflows for academic exams, engineering sprints, freelancing, and career growth.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {benefits.map((b) => (
              <div
                key={b.group}
                className="flex items-start gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6"
              >
                <CheckCircle2 className="h-6 w-6 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-base font-bold">{b.group}</h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{b.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="rounded-3xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 p-8 sm:p-12 text-white text-center shadow-2xl">
            <CalendarDays className="h-10 w-10 mx-auto mb-4 opacity-90" />
            <h2 className="text-2xl sm:text-4xl font-extrabold">Ready to Organize Every Deadline?</h2>
            <p className="mt-3 text-sm sm:text-base text-indigo-100 max-w-xl mx-auto">
              Start tracking tasks, analytics, and smart daily goals in seconds—or evaluate the full platform immediately using our Demo Sandbox.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-4">
              <Link
                to="/register"
                className="px-6 py-3 rounded-xl bg-white text-indigo-700 font-bold text-sm hover:bg-indigo-50 transition-colors"
              >
                Register Now
              </Link>
              <Link
                to="/login"
                className="px-6 py-3 rounded-xl border border-white/40 text-white font-semibold text-sm hover:bg-white/10 transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-4">
            <p className="font-semibold text-slate-700 dark:text-slate-300">TASK MANAGER REST API</p>
            <p>Built with Flask, SQLAlchemy, PostgreSQL/SQLite, JWT, React & TypeScript • IST (Asia/Kolkata)</p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center sm:justify-end gap-4 text-xs">
            <p className="font-semibold text-slate-700 dark:text-slate-300">Designed & Developed by</p>
            <p className="font-semibold text-slate-900 dark:text-white">Godithi Kiran Sri Sai Sandeep</p>
            <p className="text-slate-600 dark:text-slate-400">Full Stack Developer • Python | Flask | React | TypeScript | PostgreSQL</p>
            <div className="flex items-center gap-3">
              <a
                href="mailto:goditisandeep@gmail.com"
                className="text-indigo-600 dark:text-cyan-400 hover:underline flex items-center gap-1"
              >
                <Mail className="h-3 w-3" /> goditisandeep@gmail.com
              </a>
              <a
                href="https://github.com/GoditiSandeep"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 dark:text-cyan-400 hover:underline flex items-center gap-1"
              >
                <Github className="h-3 w-3" /> github.com/GoditiSandeep
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
