"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Database,
  FolderKanban,
  Kanban,
  ListTodo,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import {
  Avatar,
  EmptyState,
  ErrorAlert,
  LoadingSkeleton,
  PriorityBadge,
  formatDate,
  isOverdueDate,
} from "@/components/Badges";
import {
  PriorityBreakdownBar,
  ProjectProgressChart,
  TaskStatusDonut,
} from "@/components/DashboardCharts";
import ProjectModal from "@/components/ProjectModal";

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState("");
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    async function fetchDashboard() {
      try {
        const [dashRes, memRes] = await Promise.all([
          fetch("/api/dashboard"),
          fetch("/api/workspace/members"),
        ]);
        if (!dashRes.ok) {
          const d = await dashRes.json().catch(() => ({}));
          throw new Error(d.error || "Failed to load dashboard.");
        }
        const dashJson = await dashRes.json();
        const memJson = memRes.ok ? await memRes.json() : { members: [] };
        if (active) {
          setData(dashJson);
          setMembers(memJson.members || []);
          setError("");
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchDashboard();
    return () => {
      active = false;
    };
  }, [refreshTick]);

  async function handleSeedSampleData() {
    setError("");
    setSeeding(true);
    try {
      const res = await fetch("/api/workspace/seed", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not load sample workspace data.");
        return;
      }
      setRefreshTick((t) => t + 1);
    } catch {
      setError("Network error while loading sample data.");
    } finally {
      setSeeding(false);
    }
  }

  const stats = data?.stats || {
    totalProjects: 0,
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    overdueTasks: 0,
  };

  const completionRate =
    stats.totalTasks > 0
      ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
      : 0;

  const ringRadius = 28;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - completionRate / 100);

  const statCards = [
    {
      label: "Projects",
      value: stats.totalProjects,
      hint: "Active initiatives",
      icon: FolderKanban,
      dot: "bg-zinc-900",
    },
    {
      label: "Total Tasks",
      value: stats.totalTasks,
      hint: "Across workspace",
      icon: ListTodo,
      dot: "bg-sky-500",
    },
    {
      label: "Completed",
      value: stats.completedTasks,
      hint: `${completionRate}% shipped`,
      icon: CheckCircle2,
      dot: "bg-emerald-600",
    },
    {
      label: "In Flight",
      value: stats.pendingTasks,
      hint: "To Do & In Progress",
      icon: Clock,
      dot: "bg-amber-500",
    },
    {
      label: "Overdue",
      value: stats.overdueTasks,
      hint: stats.overdueTasks > 0 ? "Needs review" : "All on schedule",
      icon: AlertTriangle,
      dot: "bg-rose-500",
    },
  ];

  const isSparseWorkspace = stats.totalTasks < 3;

  return (
    <AppShell
      title="Overview"
      subtitle="Project progress, upcoming deadlines, and recent team updates"
      actions={
        <>
          <Link
            href="/kanban"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 shadow-2xs transition hover:bg-zinc-50"
          >
            <Kanban className="h-3.5 w-3.5 text-zinc-500" />
            Task Board
          </Link>
          <Link
            href="/ai"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-[#F6F5F1] px-3 py-1.5 text-xs font-medium text-zinc-800 transition hover:bg-zinc-200/70"
          >
            <Sparkles className="h-3.5 w-3.5 text-rose-500" />
            AI Assistant
          </Link>
          <button
            type="button"
            onClick={() => setProjectModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800"
          >
            <Plus className="h-3.5 w-3.5" />
            New Project
          </button>
        </>
      }
    >
      <div className="space-y-6">
        <ErrorAlert message={error} onDismiss={() => setError("")} />

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : (
          <>
            {/* Editorial Overview Card */}
            <div className="rounded-xl border border-zinc-200/90 bg-white p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
                <div className="flex items-center gap-5">
                  <div className="relative hidden h-16 w-16 shrink-0 items-center justify-center sm:flex">
                    <svg className="h-16 w-16 -rotate-90" viewBox="0 0 68 68">
                      <circle
                        cx="34"
                        cy="34"
                        r={ringRadius}
                        fill="transparent"
                        stroke="#f4f4f5"
                        strokeWidth="6"
                      />
                      <circle
                        cx="34"
                        cy="34"
                        r={ringRadius}
                        fill="transparent"
                        stroke="#18181b"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                      />
                    </svg>
                    <span className="absolute font-mono text-xs font-semibold text-zinc-900">
                      {completionRate}%
                    </span>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-600">
                      Workspace Summary
                    </p>
                    <h2 className="mt-1 text-lg font-semibold tracking-tight text-zinc-950 sm:text-xl">
                      {isSparseWorkspace
                        ? "Your workspace is ready to organize"
                        : `${stats.completedTasks} of ${stats.totalTasks} tasks completed across ${stats.totalProjects} projects`}
                    </h2>
                    <p className="mt-1 max-w-xl text-xs leading-relaxed text-zinc-500">
                      {isSparseWorkspace
                        ? "Load sample projects and tasks to explore the workspace, or draft a sprint plan using the AI Assistant."
                        : "Keep milestones moving by reviewing pending tasks or generating quick summaries for any project."}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isSparseWorkspace && (
                    <button
                      type="button"
                      onClick={handleSeedSampleData}
                      disabled={seeding}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-[#F6F5F1] px-3.5 py-2 text-xs font-medium text-zinc-900 transition hover:bg-zinc-200/70 disabled:opacity-60"
                    >
                      <Database className="h-3.5 w-3.5 text-zinc-600" />
                      {seeding ? "Loading..." : "Load Sample Projects"}
                    </button>
                  )}
                  <Link
                    href="/ai"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-zinc-800"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-rose-400" />
                    Draft Tasks with AI
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Minimalist KPI Grid */}
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
              {statCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.label}
                    className="rounded-xl border border-zinc-200/90 bg-white p-4 transition hover:border-zinc-300"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-500">
                        <span className={`h-1.5 w-1.5 rounded-full ${card.dot}`} />
                        {card.label}
                      </span>
                      <Icon className="h-4 w-4 text-zinc-400" />
                    </div>
                    <p className="mt-2.5 font-mono text-2xl font-semibold tracking-tight text-zinc-950">
                      {card.value}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-400">
                      {card.hint}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="rounded-xl border border-zinc-200/90 bg-white p-5 lg:col-span-7">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-900">
                      Project Progress
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Hover a row to see task breakdown
                    </p>
                  </div>
                  <Link
                    href="/projects"
                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900"
                  >
                    All projects
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                <ProjectProgressChart projects={data?.projectProgress || []} />
              </div>

              <div className="flex flex-col justify-between gap-5 rounded-xl border border-zinc-200/90 bg-white p-5 lg:col-span-5">
                <div>
                  <div className="mb-3">
                    <h2 className="text-sm font-semibold text-zinc-900">
                      Task Distribution
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Breakdown by workflow stage
                    </p>
                  </div>
                  <TaskStatusDonut stats={stats} />
                </div>

                <div className="border-t border-zinc-100 pt-4">
                  <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Priority Mix
                  </h3>
                  <PriorityBreakdownBar breakdown={data?.priorityBreakdown} />
                </div>
              </div>
            </div>

            {/* Team Strip */}
            {members.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200/90 bg-[#F6F5F1] px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <Users className="h-4 w-4 text-zinc-500" />
                  <span className="text-xs font-semibold text-zinc-800">
                    Team ({members.length})
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {members.slice(0, 5).map((m) => (
                    <div
                      key={m._id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white py-0.5 pl-1 pr-2.5 text-xs font-medium text-zinc-700"
                    >
                      <Avatar name={m.name} color={m.avatarColor} size="sm" />
                      <span>{m.name}</span>
                    </div>
                  ))}
                  <Link
                    href="/settings"
                    className="rounded-full border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                  >
                    Manage →
                  </Link>
                </div>
              </div>
            )}

            {/* Upcoming & Recent Activity */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="rounded-xl border border-zinc-200/90 bg-white p-5 lg:col-span-6">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 text-zinc-500" />
                    <h2 className="text-sm font-semibold text-zinc-900">
                      Upcoming Deadlines
                    </h2>
                  </div>
                  <Link
                    href="/tasks"
                    className="text-xs font-medium text-zinc-500 hover:text-zinc-900"
                  >
                    All tasks →
                  </Link>
                </div>

                {data?.upcomingTasks?.length > 0 ? (
                  <div className="divide-y divide-zinc-100">
                    {data.upcomingTasks.map((task) => {
                      const overdue = isOverdueDate(task.dueDate, task.status);
                      return (
                        <div
                          key={task._id}
                          className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-zinc-900">
                              {task.title}
                            </p>
                            <div className="mt-0.5 flex items-center gap-2 text-xs text-zinc-500">
                              <span className="inline-flex items-center gap-1.5">
                                <span
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{
                                    backgroundColor:
                                      task.projectId?.color || "#18181b",
                                  }}
                                />
                                {task.projectId?.name || "Project"}
                              </span>
                              <span>•</span>
                              <span
                                className={
                                  overdue ? "font-medium text-rose-600" : ""
                                }
                              >
                                {overdue ? "Overdue: " : "Due "}
                                {formatDate(task.dueDate)}
                              </span>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <PriorityBadge priority={task.priority} />
                            {task.assigneeId && (
                              <Avatar
                                name={task.assigneeId.name}
                                color={task.assigneeId.avatarColor}
                                size="sm"
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState
                    icon={CalendarClock}
                    title="No pending deadlines"
                    description="Tasks with due dates will appear here."
                  />
                )}
              </div>

              <div className="rounded-xl border border-zinc-200/90 bg-white p-5 lg:col-span-6">
                <div className="mb-4 flex items-center gap-2">
                  <Activity className="h-4 w-4 text-zinc-500" />
                  <h2 className="text-sm font-semibold text-zinc-900">
                    Recent Activity
                  </h2>
                </div>

                {data?.recentActivities?.length > 0 ? (
                  <div className="space-y-3">
                    {data.recentActivities.map((act) => (
                      <div key={act._id} className="flex items-start gap-2.5">
                        <Avatar name={act.actorName} size="sm" />
                        <div className="min-w-0 flex-1 border-b border-zinc-100 pb-2.5 last:border-none last:pb-0">
                          <p className="text-xs leading-relaxed text-zinc-700">
                            {act.message}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={Activity}
                    title="No activity yet"
                    description="Create a project or load sample projects to see activity."
                  />
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <ProjectModal
        open={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        onSaved={() => setRefreshTick((t) => t + 1)}
        members={members}
      />
    </AppShell>
  );
}
