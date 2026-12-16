"use client";

import { useEffect, useState } from "react";
import { CheckSquare, Edit3, Plus, Search, Trash2 } from "lucide-react";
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
import TaskModal from "@/components/TaskModal";
import TaskDetailDrawer from "@/components/TaskDetailDrawer";

export default function MyTasksPage() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);
  const [scope, setScope] = useState("all");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [projectFilter, setProjectFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [drawerTask, setDrawerTask] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    async function fetchTasks() {
      try {
        const params = new URLSearchParams();
        if (scope === "mine") params.set("mine", "true");
        if (statusFilter !== "All") params.set("status", statusFilter);
        if (priorityFilter !== "All") params.set("priority", priorityFilter);
        if (projectFilter !== "All") params.set("projectId", projectFilter);
        if (search.trim()) params.set("search", search.trim());

        const [tasksRes, projsRes, memRes] = await Promise.all([
          fetch(`/api/tasks?${params.toString()}`),
          fetch("/api/projects"),
          fetch("/api/workspace/members"),
        ]);

        if (!tasksRes.ok) {
          const d = await tasksRes.json().catch(() => ({}));
          throw new Error(d.error || "Failed to load tasks.");
        }

        const [tasksJson, projsJson, memJson] = await Promise.all([
          tasksRes.json(),
          projsRes.ok ? projsRes.json() : { projects: [] },
          memRes.ok ? memRes.json() : { members: [] },
        ]);

        if (active) {
          setTasks(tasksJson.tasks || []);
          setProjects(projsJson.projects || []);
          setMembers(memJson.members || []);
          setError("");
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchTasks();
    return () => {
      active = false;
    };
  }, [scope, statusFilter, priorityFilter, projectFilter, search, refreshTick]);

  const loadTasks = () => setRefreshTick((t) => t + 1);

  async function handleStatusChange(taskId, newStatus) {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error || "Failed to update task.");
        return;
      }
      const data = await res.json();
      setTasks((prev) =>
        prev.map((t) => (t._id === taskId ? data.task : t))
      );
    } catch {
      setError("Network error while updating task.");
    }
  }

  async function handleDelete(taskId) {
    if (!window.confirm("Delete this task?")) return;
    const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
    if (res.ok) {
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
    }
  }

  const completedCount = tasks.filter((t) => t.status === "Completed").length;
  const inProgressCount = tasks.filter((t) => t.status === "In Progress").length;
  const overdueCount = tasks.filter((t) =>
    isOverdueDate(t.dueDate, t.status)
  ).length;

  return (
    <AppShell
      title="My Tasks"
      subtitle="Filter, update, and organize tasks across your workspace"
      actions={
        <button
          type="button"
          onClick={() => {
            setEditingTask(null);
            setModalOpen(true);
          }}
          disabled={projects.length === 0}
          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          New Task
        </button>
      }
    >
      <div className="space-y-5">
        <ErrorAlert message={error} onDismiss={() => setError("")} />

        {/* Summary Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Total", val: tasks.length, cls: "text-zinc-950" },
            { label: "In Progress", val: inProgressCount, cls: "text-sky-700" },
            { label: "Completed", val: completedCount, cls: "text-emerald-700" },
            {
              label: "Overdue",
              val: overdueCount,
              cls: overdueCount > 0 ? "text-rose-600" : "text-zinc-950",
            },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-zinc-200/90 bg-white px-4 py-3"
            >
              <p className="text-[11px] font-medium text-zinc-500">{s.label}</p>
              <p className={`mt-1 font-mono text-xl font-semibold ${s.cls}`}>
                {s.val}
              </p>
            </div>
          ))}
        </div>

        {/* Controls */}
        <div className="space-y-3 rounded-xl border border-zinc-200/90 bg-white p-3.5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex rounded-lg bg-[#F6F5F1] p-1">
              <button
                type="button"
                onClick={() => setScope("all")}
                className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                  scope === "all"
                    ? "bg-white text-zinc-900 shadow-2xs"
                    : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                All Workspace Tasks
              </button>
              <button
                type="button"
                onClick={() => setScope("mine")}
                className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                  scope === "mine"
                    ? "bg-white text-zinc-900 shadow-2xs"
                    : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                Assigned to Me
              </button>
            </div>

            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title or description..."
                className="w-full rounded-lg border border-zinc-200 bg-[#FBFBFA] py-1.5 pl-9 pr-3 text-sm text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 border-t border-zinc-100 pt-3">
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 focus:border-zinc-900 focus:outline-none"
            >
              <option value="All">All Projects</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 focus:border-zinc-900 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="To Do">To Do</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 focus:border-zinc-900 focus:outline-none"
            >
              <option value="All">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={CheckSquare}
            title={
              scope === "mine"
                ? "No tasks assigned to you"
                : "No tasks match your filters"
            }
            description={
              scope === "mine"
                ? "Switch to All Workspace Tasks or create a task assigned to yourself."
                : "Try clearing your filters or create a new task."
            }
            action={
              scope === "mine" ? (
                <button
                  type="button"
                  onClick={() => setScope("all")}
                  className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
                >
                  View All Workspace Tasks
                </button>
              ) : null
            }
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-zinc-200/90 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-[#F6F5F1] text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  <tr>
                    <th className="px-4 py-3">Task</th>
                    <th className="px-4 py-3">Project</th>
                    <th className="px-4 py-3">Assignee</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Due Date</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {tasks.map((t) => {
                    const overdue = isOverdueDate(t.dueDate, t.status);
                    return (
                      <tr
                        key={t._id}
                        className="transition-colors hover:bg-[#FBFBFA]"
                      >
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => setDrawerTask(t)}
                            className={`text-left font-medium hover:underline ${
                              t.status === "Completed"
                                ? "text-zinc-400 line-through"
                                : "text-zinc-900"
                            }`}
                          >
                            {t.title}
                          </button>
                          {(t.subtasks?.length > 0 || t.comments?.length > 0) && (
                            <p className="mt-0.5 text-[11px] text-zinc-400">
                              {t.subtasks?.length > 0 &&
                                `${t.subtasks.filter((s) => s.completed).length}/${t.subtasks.length} subtasks`}
                              {t.subtasks?.length > 0 && t.comments?.length > 0 && " • "}
                              {t.comments?.length > 0 &&
                                `${t.comments.length} comment${t.comments.length === 1 ? "" : "s"}`}
                            </p>
                          )}
                          {t.description && (
                            <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-zinc-500">
                              {t.description}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{
                                backgroundColor: t.projectId?.color || "#18181b",
                              }}
                            />
                            {t.projectId?.name || "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          {t.assigneeId ? (
                            <div className="flex items-center gap-2">
                              <Avatar
                                name={t.assigneeId.name}
                                color={t.assigneeId.avatarColor}
                                size="sm"
                              />
                              <span className="text-xs text-zinc-700">
                                {t.assigneeId.name}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-zinc-400">
                              Unassigned
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <PriorityBadge priority={t.priority} />
                        </td>
                        <td className="px-4 py-3.5">
                          <select
                            value={t.status}
                            onChange={(e) =>
                              handleStatusChange(t._id, e.target.value)
                            }
                            className="rounded-md border border-zinc-200 bg-[#FBFBFA] px-2 py-1 text-xs font-medium text-zinc-700 focus:border-zinc-900 focus:outline-none"
                          >
                            <option value="To Do">To Do</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                          </select>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <span
                            className={
                              overdue
                                ? "font-medium text-rose-600"
                                : "text-zinc-500"
                            }
                          >
                            {overdue ? "Overdue: " : ""}
                            {formatDate(t.dueDate)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTask(t);
                                setModalOpen(true);
                              }}
                              className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800"
                              title="Edit"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(t._id)}
                              className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <TaskModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => loadTasks()}
        task={editingTask}
        projects={projects}
        members={members}
      />

      <TaskDetailDrawer
        task={drawerTask}
        members={members}
        onClose={() => setDrawerTask(null)}
        onUpdated={(updated) => {
          setTasks((prev) =>
            prev.map((x) => (x._id === updated._id ? updated : x))
          );
          setDrawerTask(updated);
        }}
      />
    </AppShell>
  );
}
