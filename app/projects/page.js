"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Edit3,
  FolderKanban,
  Kanban,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import {
  Avatar,
  EmptyState,
  ErrorAlert,
  LoadingSkeleton,
  ProjectStatusBadge,
  formatDate,
} from "@/components/Badges";
import ProjectModal from "@/components/ProjectModal";

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    async function fetchProjects() {
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (statusFilter !== "All") params.set("status", statusFilter);

        const [projRes, memRes] = await Promise.all([
          fetch(`/api/projects?${params.toString()}`),
          fetch("/api/workspace/members"),
        ]);
        if (!projRes.ok) {
          const d = await projRes.json().catch(() => ({}));
          throw new Error(d.error || "Failed to load projects.");
        }
        const projJson = await projRes.json();
        const memJson = memRes.ok ? await memRes.json() : { members: [] };
        if (active) {
          setProjects(projJson.projects || []);
          setMembers(memJson.members || []);
          setError("");
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchProjects();
    return () => {
      active = false;
    };
  }, [search, statusFilter, refreshTick]);

  async function handleDelete(project) {
    if (
      !window.confirm(
        `Delete "${project.name}" and all of its tasks? This cannot be undone.`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/projects/${project._id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error || "Failed to delete project.");
        return;
      }
      setProjects((prev) => prev.filter((p) => p._id !== project._id));
    } catch {
      setError("Network error while deleting project.");
    }
  }

  const activeCount = projects.filter((p) => p.status === "Active").length;
  const completedCount = projects.filter((p) => p.status === "Completed").length;
  const avgProgress =
    projects.length > 0
      ? Math.round(
          projects.reduce((acc, p) => acc + (p.progress || 0), 0) /
            projects.length
        )
      : 0;

  return (
    <AppShell
      title="Projects"
      subtitle="Track initiatives, deadlines, team ownership, and progress"
      actions={
        <>
          <Link
            href="/ai"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-[#F6F5F1] px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-200/70"
          >
            <Sparkles className="h-3.5 w-3.5 text-rose-500" />
            AI Task Plan
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditingProject(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
          >
            <Plus className="h-3.5 w-3.5" />
            New Project
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <ErrorAlert message={error} onDismiss={() => setError("")} />

        {/* Summary Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Total", val: projects.length },
            { label: "Active", val: activeCount },
            { label: "Completed", val: completedCount },
            { label: "Avg Progress", val: `${avgProgress}%` },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-zinc-200/90 bg-white px-4 py-3"
            >
              <p className="text-[11px] font-medium text-zinc-500">
                {stat.label}
              </p>
              <p className="mt-1 font-mono text-xl font-semibold text-zinc-900">
                {stat.val}
              </p>
            </div>
          ))}
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col gap-3 rounded-xl border border-zinc-200/90 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className="w-full rounded-lg border border-zinc-200 bg-[#FBFBFA] py-1.5 pl-9 pr-3 text-sm text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F6F5F1] p-1">
            {["All", "Active", "On Hold", "Completed"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                  statusFilter === st
                    ? "bg-white text-zinc-900 shadow-2xs"
                    : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Projects Grid */}
        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : projects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No projects found"
            description="Create your first project to organize tasks and collaborate with your team."
            action={
              <button
                type="button"
                onClick={() => {
                  setEditingProject(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Create Project
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => {
              const total = p.totalTasks || 0;
              const compPct = total ? (p.completedTasks / total) * 100 : 0;
              const progPct = total ? (p.inProgressTasks / total) * 100 : 0;
              return (
                <div
                  key={p._id}
                  className="group flex flex-col justify-between rounded-xl border border-zinc-200/90 bg-white p-5 transition hover:border-zinc-300"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: p.color || "#18181b" }}
                        />
                        <Link
                          href={`/projects/${p._id}`}
                          className="text-sm font-semibold text-zinc-900 hover:underline"
                        >
                          {p.name}
                        </Link>
                      </div>
                      <ProjectStatusBadge status={p.status} />
                    </div>

                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-500">
                      {p.description || "No description provided."}
                    </p>

                    <div className="mt-4 rounded-lg border border-zinc-100 bg-[#FBFBFA] p-3">
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="text-zinc-500">
                          {p.completedTasks} of {total} tasks
                        </span>
                        <span className="font-mono font-semibold text-zinc-900">
                          {p.progress}%
                        </span>
                      </div>
                      <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/80">
                        {total > 0 && (
                          <>
                            <div
                              className="h-full bg-emerald-600"
                              style={{ width: `${compPct}%` }}
                            />
                            <div
                              className="h-full bg-sky-500"
                              style={{ width: `${progPct}%` }}
                            />
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-zinc-100 pt-3.5">
                    <div className="flex items-center justify-between">
                      <div className="flex -space-x-1.5">
                        {(p.memberIds || []).slice(0, 4).map((m) => (
                          <Avatar
                            key={m._id}
                            name={m.name}
                            color={m.avatarColor}
                            size="sm"
                          />
                        ))}
                        {(p.memberIds || []).length > 4 && (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-zinc-100 text-[10px] font-semibold text-zinc-600">
                            +{p.memberIds.length - 4}
                          </span>
                        )}
                      </div>

                      {p.deadline && (
                        <div className="flex items-center gap-1 text-[11px] text-zinc-500">
                          <Calendar className="h-3 w-3 text-zinc-400" />
                          <span>{formatDate(p.deadline)}</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-3.5 flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <Link
                          href={`/kanban?projectId=${p._id}`}
                          className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800"
                          title="Open Task Board"
                        >
                          <Kanban className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProject(p);
                            setModalOpen(true);
                          }}
                          className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800"
                          title="Edit project"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          className="rounded-md p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete project"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <Link
                        href={`/projects/${p._id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-zinc-700 hover:text-zinc-950"
                      >
                        Open
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ProjectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => setRefreshTick((t) => t + 1)}
        project={editingProject}
        members={members}
      />
    </AppShell>
  );
}
