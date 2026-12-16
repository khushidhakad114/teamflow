"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Calendar,
  Edit3,
  Kanban,
  Plus,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import {
  Avatar,
  EmptyState,
  ErrorAlert,
  LoadingSkeleton,
  PriorityBadge,
  ProjectStatusBadge,
  formatDate,
  isOverdueDate,
} from "@/components/Badges";
import ProjectModal from "@/components/ProjectModal";
import TaskModal from "@/components/TaskModal";
import TaskDetailDrawer from "@/components/TaskDetailDrawer";

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const router = useRouter();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [activities, setActivities] = useState([]);
  const [members, setMembers] = useState([]);
  const [allProjects, setAllProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [drawerTask, setDrawerTask] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    async function fetchDetails() {
      try {
        const [detailRes, memRes, projsRes] = await Promise.all([
          fetch(`/api/projects/${id}`),
          fetch("/api/workspace/members"),
          fetch("/api/projects"),
        ]);
        if (!detailRes.ok) {
          const d = await detailRes.json().catch(() => ({}));
          throw new Error(d.error || "Failed to load project details.");
        }
        const detailJson = await detailRes.json();
        const memJson = memRes.ok ? await memRes.json() : { members: [] };
        const projsJson = projsRes.ok
          ? await projsRes.json()
          : { projects: [] };

        if (active) {
          setProject(detailJson.project);
          setTasks(detailJson.tasks || []);
          setActivities(detailJson.activities || []);
          setMembers(memJson.members || []);
          setAllProjects(projsJson.projects || []);
          setError("");
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchDetails();
    return () => {
      active = false;
    };
  }, [id, refreshTick]);

  const loadDetails = () => setRefreshTick((t) => t + 1);

  async function handleStatusChange(taskId, newStatus) {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        loadDetails();
      }
    } catch {
      setError("Failed to update task status.");
    }
  }

  async function handleDeleteTask(taskId) {
    if (!window.confirm("Delete this task?")) return;
    const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
    if (res.ok) {
      loadDetails();
    }
  }

  async function handleDeleteProject() {
    if (
      !window.confirm(
        `Delete project "${project?.name}" and all its tasks?`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/projects");
    }
  }

  const todoCount = tasks.filter((t) => t.status === "To Do").length;
  const inProgressCount = tasks.filter((t) => t.status === "In Progress").length;
  const completedCount = tasks.filter((t) => t.status === "Completed").length;

  return (
    <AppShell
      title={project?.name || "Project Details"}
      subtitle="Deliverables, team assignments, and project updates"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Projects
          </Link>
          <Link
            href={`/ai?tab=summary&projectId=${id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-[#F6F5F1] px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-200/70"
          >
            <Sparkles className="h-3.5 w-3.5 text-rose-500" />
            AI Summary
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditingTask(null);
              setTaskModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Task
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        <ErrorAlert message={error} onDismiss={() => setError("")} />

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : !project ? (
          <EmptyState
            title="Project not found"
            description="This project may have been deleted or belongs to another workspace."
            action={
              <Link
                href="/projects"
                className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white"
              >
                Back to Projects
              </Link>
            }
          />
        ) : (
          <>
            {/* Overview Card */}
            <div className="rounded-xl border border-zinc-200/90 bg-white p-6">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: project.color || "#18181b" }}
                    />
                    <h2 className="text-lg font-semibold text-zinc-950">
                      {project.name}
                    </h2>
                    <ProjectStatusBadge status={project.status} />
                  </div>
                  <p className="max-w-3xl text-sm leading-relaxed text-zinc-600">
                    {project.description || "No project description added."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/kanban?projectId=${project._id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-[#FBFBFA] px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                  >
                    <Kanban className="h-3.5 w-3.5" />
                    Task Board
                  </Link>
                  <button
                    type="button"
                    onClick={() => setProjectModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteProject}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 border-t border-zinc-100 pt-5 md:grid-cols-3">
                <div className="rounded-lg border border-zinc-100 bg-[#FBFBFA] p-3.5">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-500">Progress</span>
                    <span className="font-mono font-semibold text-zinc-900">
                      {project.completedTasks}/{project.totalTasks} (
                      {project.progress}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
                    <div
                      className="h-full rounded-full bg-zinc-900"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center gap-2.5 text-[11px] text-zinc-500">
                    <span>To Do: {todoCount}</span>
                    <span>•</span>
                    <span>In Progress: {inProgressCount}</span>
                    <span>•</span>
                    <span>Done: {completedCount}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-lg border border-zinc-100 bg-[#FBFBFA] p-3.5">
                  <Calendar className="h-4 w-4 text-zinc-400" />
                  <div>
                    <p className="text-[11px] text-zinc-400">Deadline</p>
                    <p className="text-sm font-medium text-zinc-900">
                      {formatDate(project.deadline)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-lg border border-zinc-100 bg-[#FBFBFA] p-3.5">
                  <Users className="h-4 w-4 shrink-0 text-zinc-400" />
                  <div>
                    <p className="text-[11px] text-zinc-400">Team</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {(project.memberIds || []).length === 0 ? (
                        <span className="text-xs text-zinc-500">
                          No members assigned
                        </span>
                      ) : (
                        project.memberIds.map((m) => (
                          <span
                            key={m._id}
                            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white py-0.5 pl-1 pr-2 text-xs font-medium text-zinc-700"
                          >
                            <Avatar
                              name={m.name}
                              color={m.avatarColor}
                              size="sm"
                            />
                            {m.name}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Tasks & Activity Split */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="rounded-xl border border-zinc-200/90 bg-white p-5 lg:col-span-8">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-zinc-900">
                    Tasks ({tasks.length})
                  </h3>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/ai?projectId=${project._id}`}
                      className="rounded-md bg-[#F6F5F1] px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-200/70"
                    >
                      + AI Tasks
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTask(null);
                        setTaskModalOpen(true);
                      }}
                      className="rounded-md bg-zinc-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-zinc-800"
                    >
                      + Add Task
                    </button>
                  </div>
                </div>

                {tasks.length === 0 ? (
                  <EmptyState
                    title="No tasks in this project yet"
                    description="Add tasks manually or use the AI Task Generator to build a starter plan."
                    action={
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTask(null);
                          setTaskModalOpen(true);
                        }}
                        className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white"
                      >
                        Create First Task
                      </button>
                    }
                  />
                ) : (
                  <div className="divide-y divide-zinc-100">
                    {tasks.map((t) => {
                      const overdue = isOverdueDate(t.dueDate, t.status);
                      return (
                        <div
                          key={t._id}
                          className="flex flex-col justify-between gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => setDrawerTask(t)}
                              className={`text-left text-sm font-medium hover:underline ${
                                t.status === "Completed"
                                  ? "text-zinc-400 line-through"
                                  : "text-zinc-900"
                              }`}
                            >
                              {t.title}
                            </button>
                            {t.description && (
                              <p className="mt-0.5 line-clamp-1 text-xs text-zinc-500">
                                {t.description}
                              </p>
                            )}
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                              <PriorityBadge priority={t.priority} />
                              {t.dueDate && (
                                <span
                                  className={
                                    overdue ? "font-medium text-rose-600" : ""
                                  }
                                >
                                  {overdue ? "Overdue: " : "Due "}
                                  {formatDate(t.dueDate)}
                                </span>
                              )}
                              {t.assigneeId && (
                                <span>• {t.assigneeId.name}</span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <select
                              value={t.status}
                              onChange={(e) =>
                                handleStatusChange(t._id, e.target.value)
                              }
                              className="rounded-lg border border-zinc-200 bg-[#FBFBFA] px-2.5 py-1 text-xs font-medium text-zinc-700 focus:border-zinc-900 focus:outline-none"
                            >
                              <option value="To Do">To Do</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Completed">Completed</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTask(t);
                                setTaskModalOpen(true);
                              }}
                              className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                              title="Edit task"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTask(t._id)}
                              className="rounded-md p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete task"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-zinc-200/90 bg-white p-5 lg:col-span-4">
                <div className="mb-4 flex items-center gap-2">
                  <Activity className="h-4 w-4 text-zinc-500" />
                  <h3 className="text-sm font-semibold text-zinc-900">
                    Activity
                  </h3>
                </div>
                {activities.length === 0 ? (
                  <p className="text-xs text-zinc-400">
                    No recent updates for this project.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {activities.map((a) => (
                      <div key={a._id} className="flex items-start gap-2.5">
                        <Avatar name={a.actorName} size="sm" />
                        <div className="flex-1 border-b border-zinc-100 pb-2.5 last:border-none last:pb-0">
                          <p className="text-xs text-zinc-700">{a.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <ProjectModal
        open={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        onSaved={() => loadDetails()}
        project={project}
        members={members}
      />

      <TaskModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        onSaved={() => loadDetails()}
        task={editingTask}
        projects={allProjects}
        members={members}
        defaultProjectId={id}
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
          loadDetails();
        }}
      />
    </AppShell>
  );
}
