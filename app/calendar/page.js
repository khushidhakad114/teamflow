"use client";

import { useEffect, useState } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import {
  ErrorAlert,
  LoadingSkeleton,
  PriorityBadge,
  formatDate,
  isOverdueDate,
} from "@/components/Badges";
import TaskModal from "@/components/TaskModal";
import TaskDetailDrawer from "@/components/TaskDetailDrawer";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function CalendarPage() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);
  const [projectFilter, setProjectFilter] = useState("All");
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState(() => toIsoDate(new Date()));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTask, setActiveTask] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const params = new URLSearchParams();
        if (projectFilter !== "All") params.set("projectId", projectFilter);
        const [tRes, pRes, mRes] = await Promise.all([
          fetch(`/api/tasks?${params.toString()}`),
          fetch("/api/projects"),
          fetch("/api/workspace/members"),
        ]);
        if (!tRes.ok) throw new Error("Failed to load schedule.");
        const [tJson, pJson, mJson] = await Promise.all([
          tRes.json(),
          pRes.ok ? pRes.json() : { projects: [] },
          mRes.ok ? mRes.json() : { members: [] },
        ]);
        if (active) {
          setTasks(tJson.tasks || []);
          setProjects(pJson.projects || []);
          setMembers(mJson.members || []);
          setError("");
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [projectFilter, refreshTick]);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDayOffset; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(new Date(year, month, day));
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const tasksByDay = new Map();
  for (const t of tasks) {
    if (!t.dueDate) continue;
    const key = new Date(t.dueDate).toISOString().slice(0, 10);
    if (!tasksByDay.has(key)) tasksByDay.set(key, []);
    tasksByDay.get(key).push(t);
  }

  const todayKey = toIsoDate(new Date());
  const selectedTasks = tasksByDay.get(selectedDay) || [];

  return (
    <AppShell
      title="Calendar"
      subtitle="View task deadlines across the month and schedule upcoming work"
      actions={
        <div className="flex items-center gap-2">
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
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            disabled={projects.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            New Task
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        <ErrorAlert message={error} onDismiss={() => setError("")} />

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Monthly Grid */}
            <div className="rounded-xl border border-zinc-200/90 bg-white p-5 lg:col-span-8">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-zinc-950">
                  {currentMonth.toLocaleString("en-US", {
                    month: "long",
                    year: "numeric",
                  })}
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentMonth(new Date(year, month - 1, 1))
                    }
                    className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-50"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      setCurrentMonth(
                        new Date(now.getFullYear(), now.getMonth(), 1)
                      );
                      setSelectedDay(toIsoDate(now));
                    }}
                    className="rounded-lg border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentMonth(new Date(year, month + 1, 1))
                    }
                    className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-50"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 border-b border-zinc-200 pb-2 text-center text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                {WEEKDAYS.map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>

              <div className="mt-2 grid grid-cols-7 gap-1.5">
                {cells.map((dateObj, idx) => {
                  if (!dateObj) {
                    return (
                      <div
                        key={`empty-${idx}`}
                        className="min-h-[86px] rounded-lg bg-[#FBFBFA]"
                      />
                    );
                  }
                  const key = toIsoDate(dateObj);
                  const dayTasks = tasksByDay.get(key) || [];
                  const isToday = key === todayKey;
                  const isSelected = key === selectedDay;

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedDay(key)}
                      className={`flex min-h-[86px] flex-col items-start rounded-lg border p-2 text-left transition ${
                        isSelected
                          ? "border-zinc-900 bg-[#F6F5F1]"
                          : "border-zinc-200/70 bg-white hover:border-zinc-300"
                      }`}
                    >
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full font-mono text-[11px] font-medium ${
                          isToday
                            ? "bg-zinc-900 text-white"
                            : "text-zinc-700"
                        }`}
                      >
                        {dateObj.getDate()}
                      </span>

                      <div className="mt-1.5 w-full space-y-1">
                        {dayTasks.slice(0, 2).map((t) => (
                          <div
                            key={t._id}
                            className={`truncate rounded px-1.5 py-0.5 text-[10px] font-medium ${
                              t.status === "Completed"
                                ? "bg-emerald-50 text-emerald-700 line-through"
                                : isOverdueDate(t.dueDate, t.status)
                                ? "bg-rose-50 text-rose-700"
                                : "bg-[#F6F5F1] text-zinc-800"
                            }`}
                          >
                            {t.title}
                          </div>
                        ))}
                        {dayTasks.length > 2 && (
                          <span className="block px-1 text-[10px] font-medium text-zinc-400">
                            +{dayTasks.length - 2} more
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Day Agenda Drawer */}
            <div className="rounded-xl border border-zinc-200/90 bg-white p-5 lg:col-span-4">
              <div className="mb-4 flex items-center justify-between border-b border-zinc-100 pb-3">
                <div className="flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4 text-zinc-500" />
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-900">
                      {formatDate(selectedDay)}
                    </h3>
                    <p className="text-[11px] text-zinc-400">
                      {selectedTasks.length} task
                      {selectedTasks.length === 1 ? "" : "s"} due
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  disabled={projects.length === 0}
                  className="rounded-md border border-zinc-200 bg-[#F6F5F1] px-2.5 py-1 text-xs font-medium text-zinc-800 hover:bg-zinc-200/70 disabled:opacity-50"
                >
                  + Add
                </button>
              </div>

              {selectedTasks.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-xs font-medium text-zinc-600">
                    Nothing due on this date
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-400">
                    Click + Add to schedule a task for {formatDate(selectedDay)}.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {selectedTasks.map((t) => (
                    <button
                      key={t._id}
                      type="button"
                      onClick={() => setActiveTask(t)}
                      className="block w-full rounded-lg border border-zinc-200/80 bg-[#FBFBFA] p-3 text-left transition hover:border-zinc-300 hover:bg-white"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-zinc-500">
                          {t.projectId?.name || "Project"}
                        </span>
                        <PriorityBadge priority={t.priority} />
                      </div>
                      <p
                        className={`mt-1.5 text-sm font-medium ${
                          t.status === "Completed"
                            ? "text-zinc-400 line-through"
                            : "text-zinc-900"
                        }`}
                      >
                        {t.title}
                      </p>
                      <p className="mt-1 text-[11px] text-zinc-400">
                        {t.status} • {t.assigneeId?.name || "Unassigned"}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <TaskModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => setRefreshTick((t) => t + 1)}
        projects={projects}
        members={members}
        task={null}
        defaultProjectId={projectFilter !== "All" ? projectFilter : ""}
      />

      <TaskDetailDrawer
        task={activeTask}
        members={members}
        onClose={() => setActiveTask(null)}
        onUpdated={(updated) => {
          setTasks((prev) =>
            prev.map((x) => (x._id === updated._id ? updated : x))
          );
          setActiveTask(updated);
        }}
      />
    </AppShell>
  );
}
