"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Edit3,
  GripVertical,
  Kanban,
  Plus,
  Search,
  Trash2,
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
import TaskModal from "@/components/TaskModal";
import TaskDetailDrawer from "@/components/TaskDetailDrawer";

const COLUMNS = [
  { id: "To Do", label: "To Do", dot: "bg-zinc-400" },
  { id: "In Progress", label: "In Progress", dot: "bg-sky-500" },
  { id: "Completed", label: "Completed", dot: "bg-emerald-600" },
];

const STATUS_ORDER = ["To Do", "In Progress", "Completed"];

function KanbanContent() {
  const searchParams = useSearchParams();
  const initialProjectId = searchParams.get("projectId") || "All";

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);
  const [projectFilter, setProjectFilter] = useState(initialProjectId);
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [draggingTaskId, setDraggingTaskId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [drawerTask, setDrawerTask] = useState(null);
  const [defaultStatus, setDefaultStatus] = useState("To Do");
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    async function fetchBoard() {
      try {
        const params = new URLSearchParams();
        if (projectFilter !== "All") params.set("projectId", projectFilter);
        if (priorityFilter !== "All") params.set("priority", priorityFilter);
        if (search.trim()) params.set("search", search.trim());

        const [tasksRes, projsRes, memRes] = await Promise.all([
          fetch(`/api/tasks?${params.toString()}`),
          fetch("/api/projects"),
          fetch("/api/workspace/members"),
        ]);

        if (!tasksRes.ok) {
          const d = await tasksRes.json().catch(() => ({}));
          throw new Error(d.error || "Failed to load task board.");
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
    fetchBoard();
    return () => {
      active = false;
    };
  }, [projectFilter, priorityFilter, search, refreshTick]);

  const loadBoard = () => setRefreshTick((t) => t + 1);

  async function moveTask(taskId, targetStatus) {
    const task = tasks.find((t) => t._id === taskId);
    if (!task || task.status === targetStatus) return;

    const previousTasks = tasks;
    setTasks((prev) =>
      prev.map((t) => (t._id === taskId ? { ...t, status: targetStatus } : t))
    );

    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: targetStatus }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Failed to update task status.");
      }
      const data = await res.json();
      setTasks((prev) =>
        prev.map((t) => (t._id === taskId ? data.task : t))
      );
    } catch (err) {
      setTasks(previousTasks);
      setError(err.message);
    }
  }

  async function handleDeleteTask(taskId) {
    if (!window.confirm("Delete this task?")) return;
    const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
    if (res.ok) {
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
    }
  }

  function handleDragStart(e, taskId) {
    setDraggingTaskId(taskId);
    e.dataTransfer.setData("text/plain", taskId);
    e.dataTransfer.effectAllowed = "move";
  }

  function handleDragOver(e, colId) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverCol !== colId) {
      setDragOverCol(colId);
    }
  }

  function handleDrop(e, colId) {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("text/plain") || draggingTaskId;
    setDraggingTaskId(null);
    setDragOverCol(null);
    if (taskId) {
      moveTask(taskId, colId);
    }
  }

  return (
    <AppShell
      title="Task Board"
      subtitle="Drag cards or use quick arrows to move tasks across stages"
      actions={
        <button
          type="button"
          onClick={() => {
            setEditingTask(null);
            setDefaultStatus("To Do");
            setModalOpen(true);
          }}
          disabled={projects.length === 0}
          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Task
        </button>
      }
    >
      <div className="space-y-5">
        <ErrorAlert message={error} onDismiss={() => setError("")} />

        {/* Filter Bar */}
        <div className="flex flex-col gap-3 rounded-xl border border-zinc-200/90 bg-white p-3.5 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search board tasks..."
              className="w-full rounded-lg border border-zinc-200 bg-[#FBFBFA] py-1.5 pl-9 pr-3 text-sm text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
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
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 focus:border-zinc-900 focus:outline-none"
            >
              <option value="All">All Priorities</option>
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : projects.length === 0 ? (
          <EmptyState
            icon={Kanban}
            title="Create a project first"
            description="Tasks live inside projects. Create a project or load sample projects on your Dashboard."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {COLUMNS.map((col) => {
              const colTasks = tasks.filter((t) => t.status === col.id);
              const isOver = dragOverCol === col.id;

              return (
                <div
                  key={col.id}
                  onDragOver={(e) => handleDragOver(e, col.id)}
                  onDragLeave={() => setDragOverCol(null)}
                  onDrop={(e) => handleDrop(e, col.id)}
                  className={`flex min-h-[500px] flex-col rounded-xl border p-3 transition ${
                    isOver
                      ? "border-zinc-900 bg-zinc-100/90"
                      : "border-zinc-200/80 bg-[#F6F5F1]"
                  }`}
                >
                  {/* Column Header */}
                  <div className="mb-3 flex items-center justify-between px-1 py-1">
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${col.dot}`} />
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-700">
                        {col.label}
                      </h2>
                      <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-600">
                        {colTasks.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTask(null);
                        setDefaultStatus(col.id);
                        setModalOpen(true);
                      }}
                      className="rounded-md p-1 text-zinc-500 hover:bg-white hover:text-zinc-900"
                      title={`Add task to ${col.label}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Cards */}
                  <div className="flex-1 space-y-2.5">
                    {colTasks.length === 0 ? (
                      <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-zinc-300 text-xs text-zinc-400">
                        Drop tasks here
                      </div>
                    ) : (
                      colTasks.map((task) => {
                        const overdue = isOverdueDate(task.dueDate, task.status);
                        const isDragging = draggingTaskId === task._id;
                        const statusIdx = STATUS_ORDER.indexOf(task.status);
                        const prevStatus =
                          statusIdx > 0 ? STATUS_ORDER[statusIdx - 1] : null;
                        const nextStatus =
                          statusIdx < STATUS_ORDER.length - 1
                            ? STATUS_ORDER[statusIdx + 1]
                            : null;

                        return (
                          <div
                            key={task._id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, task._id)}
                            onDragEnd={() => {
                              setDraggingTaskId(null);
                              setDragOverCol(null);
                            }}
                            className={`group cursor-grab rounded-lg border border-zinc-200/90 bg-white p-3.5 shadow-2xs transition hover:border-zinc-300 active:cursor-grabbing ${
                              isDragging ? "opacity-50" : ""
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium text-zinc-500">
                                <GripVertical className="h-3 w-3 shrink-0 text-zinc-300" />
                                <span
                                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                                  style={{
                                    backgroundColor:
                                      task.projectId?.color || "#18181b",
                                  }}
                                />
                                <span className="truncate">
                                  {task.projectId?.name || "Project"}
                                </span>
                              </div>
                              <PriorityBadge priority={task.priority} />
                            </div>

                            <button
                              type="button"
                              onClick={() => setDrawerTask(task)}
                              className="mt-2 block text-left text-sm font-medium text-zinc-900 hover:underline"
                            >
                              {task.title}
                            </button>
                            {task.description && (
                              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-500">
                                {task.description}
                              </p>
                            )}

                            <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-2.5">
                              <div className="flex items-center gap-2">
                                {task.assigneeId ? (
                                  <Avatar
                                    name={task.assigneeId.name}
                                    color={task.assigneeId.avatarColor}
                                    size="sm"
                                  />
                                ) : (
                                  <span className="text-[11px] text-zinc-400">
                                    Unassigned
                                  </span>
                                )}
                                {task.dueDate && (
                                  <span
                                    className={`inline-flex items-center gap-1 text-[11px] ${
                                      overdue
                                        ? "font-medium text-rose-600"
                                        : "text-zinc-500"
                                    }`}
                                  >
                                    <Calendar className="h-3 w-3" />
                                    {formatDate(task.dueDate)}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-0.5">
                                {prevStatus && (
                                  <button
                                    type="button"
                                    onClick={() => moveTask(task._id, prevStatus)}
                                    className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800"
                                    title={`Move to ${prevStatus}`}
                                  >
                                    <ArrowLeft className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                {nextStatus && (
                                  <button
                                    type="button"
                                    onClick={() => moveTask(task._id, nextStatus)}
                                    className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800"
                                    title={`Move to ${nextStatus}`}
                                  >
                                    <ArrowRight className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingTask(task);
                                    setModalOpen(true);
                                  }}
                                  className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800"
                                  title="Edit task"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTask(task._id)}
                                  className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                                  title="Delete task"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <TaskModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => loadBoard()}
        task={editingTask}
        projects={projects}
        members={members}
        defaultProjectId={projectFilter !== "All" ? projectFilter : ""}
        defaultStatus={defaultStatus}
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

export default function KanbanPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FBFBFA]" />}>
      <KanbanContent />
    </Suspense>
  );
}
