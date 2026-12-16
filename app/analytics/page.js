"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, Download } from "lucide-react";
import AppShell from "@/components/AppShell";
import {
  Avatar,
  ErrorAlert,
  LoadingSkeleton,
  ProjectStatusBadge,
  formatDate,
} from "@/components/Badges";

const EVENT_TYPES = [
  { value: "All", label: "All Events" },
  { value: "project_created", label: "Projects Created" },
  { value: "task_added", label: "Tasks Added" },
  { value: "task_completed", label: "Tasks Completed" },
  { value: "task_assigned", label: "Assignments" },
];

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [eventFilter, setEventFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`/api/analytics?type=${encodeURIComponent(eventFilter)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load analytics.");
        return res.json();
      })
      .then((json) => {
        if (active) {
          setData(json);
          setError("");
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [eventFilter]);

  function handleExportCsv() {
    const rows = data?.tasksForExport || [];
    const header = ["Title", "Project", "Assignee", "Priority", "Status", "Due Date"];
    const escapeCell = (val) =>
      `"${String(val || "").replace(/"/g, '""')}"`;
    const csv = [
      header.join(","),
      ...rows.map((r) =>
        [r.title, r.project, r.assignee, r.priority, r.status, r.dueDate]
          .map(escapeCell)
          .join(",")
      ),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `teamflow-tasks-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const summary = data?.summary || {};

  return (
    <AppShell
      title="Analytics & Activity"
      subtitle="Delivery metrics, project health report, and workspace audit trail"
      actions={
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={!data?.tasksForExport?.length}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          Export Tasks CSV
        </button>
      }
    >
      <div className="space-y-5">
        <ErrorAlert message={error} onDismiss={() => setError("")} />

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : (
          <>
            {/* Top Summary Strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Completion Rate", val: `${summary.completionRate || 0}%` },
                { label: "Completed Tasks", val: summary.completedTasks || 0 },
                { label: "Overdue Tasks", val: summary.overdueTasks || 0 },
                { label: "Team Docs", val: summary.docsCount || 0 },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl border border-zinc-200/90 bg-white p-4"
                >
                  <p className="text-[11px] font-medium text-zinc-500">
                    {m.label}
                  </p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-zinc-950">
                    {m.val}
                  </p>
                </div>
              ))}
            </div>

            {/* Project Health Table */}
            <div className="overflow-hidden rounded-xl border border-zinc-200/90 bg-white">
              <div className="border-b border-zinc-200/80 px-5 py-3.5">
                <h2 className="text-sm font-semibold text-zinc-900">
                  Project Health Comparison
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-zinc-200 bg-[#F6F5F1] text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    <tr>
                      <th className="px-4 py-3">Project</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Tasks</th>
                      <th className="px-4 py-3">Overdue</th>
                      <th className="px-4 py-3">Deadline</th>
                      <th className="px-4 py-3">Progress</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {(data?.projectHealth || []).map((p) => (
                      <tr key={p._id} className="hover:bg-[#FBFBFA]">
                        <td className="px-4 py-3 font-medium text-zinc-900">
                          <Link
                            href={`/projects/${p._id}`}
                            className="inline-flex items-center gap-2 hover:underline"
                          >
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: p.color || "#18181b" }}
                            />
                            {p.name}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <ProjectStatusBadge status={p.status} />
                        </td>
                        <td className="px-4 py-3 font-mono text-zinc-700">
                          {p.completedTasks}/{p.totalTasks}
                        </td>
                        <td className="px-4 py-3 font-mono">
                          <span
                            className={
                              p.overdueTasks > 0
                                ? "font-semibold text-rose-600"
                                : "text-zinc-500"
                            }
                          >
                            {p.overdueTasks}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-zinc-500">
                          {formatDate(p.deadline)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-zinc-100">
                              <div
                                className="h-full rounded-full bg-zinc-900"
                                style={{ width: `${p.progress}%` }}
                              />
                            </div>
                            <span className="font-mono font-semibold text-zinc-800">
                              {p.progress}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Filterable Audit Trail */}
            <div className="rounded-xl border border-zinc-200/90 bg-white p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-zinc-500" />
                  <h2 className="text-sm font-semibold text-zinc-900">
                    Workspace Audit Trail
                  </h2>
                </div>
                <div className="flex flex-wrap gap-1 rounded-lg bg-[#F6F5F1] p-1">
                  {EVENT_TYPES.map((ev) => (
                    <button
                      key={ev.value}
                      type="button"
                      onClick={() => setEventFilter(ev.value)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                        eventFilter === ev.value
                          ? "bg-white text-zinc-900 shadow-2xs"
                          : "text-zinc-500 hover:text-zinc-900"
                      }`}
                    >
                      {ev.label}
                    </button>
                  ))}
                </div>
              </div>

              {(data?.activities || []).length === 0 ? (
                <p className="py-6 text-center text-xs text-zinc-400">
                  No activity matching this filter.
                </p>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {data.activities.map((a) => (
                    <div
                      key={a._id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <Avatar name={a.actorName} size="sm" />
                        <p className="text-xs text-zinc-800">{a.message}</p>
                      </div>
                      <span className="shrink-0 rounded bg-[#F6F5F1] px-2 py-0.5 text-[11px] font-medium capitalize text-zinc-600">
                        {String(a.type || "event").replace(/_/g, " ")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
