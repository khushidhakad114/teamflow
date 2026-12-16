"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  KeyRound,
  ListPlus,
  Sparkles,
  Wand2,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import { ErrorAlert, PriorityBadge } from "@/components/Badges";

const SAMPLE_BRIEFS = [
  {
    label: "Customer Onboarding Portal",
    text: "Launch a self-serve customer onboarding portal with email verification, interactive setup checklist, billing subscription setup, team member invites, and activation analytics.",
  },
  {
    label: "Mobile App v2 Release",
    text: "Prepare v2.0 mobile app release including push notifications, offline sync caching, biometric sign-in, beta testing feedback fixes, and App Store submission assets.",
  },
  {
    label: "API Performance Sprint",
    text: "Improve backend API response times with database indexing, response caching, rate-limit headers, load testing benchmarks, and monitoring alerts.",
  },
];

function AiAssistantContent() {
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "summary" ? "summary" : "generator";
  const initialProjectId = searchParams.get("projectId") || "";

  const [tab, setTab] = useState(initialTab);
  const [aiConfigured, setAiConfigured] = useState(true);
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Task Generator state
  const [targetProjectId, setTargetProjectId] = useState(initialProjectId);
  const [projectDescription, setProjectDescription] = useState("");
  const [taskCount, setTaskCount] = useState(7);
  const [generating, setGenerating] = useState(false);
  const [generatedTasks, setGeneratedTasks] = useState([]);
  const [savingTasks, setSavingTasks] = useState(false);

  // Project Summary state
  const [summaryProjectId, setSummaryProjectId] = useState(initialProjectId);
  const [summarizing, setSummarizing] = useState(false);
  const [summaryResult, setSummaryResult] = useState(null);

  useEffect(() => {
    Promise.all([fetch("/api/ai/status"), fetch("/api/projects")])
      .then(async ([statusRes, projRes]) => {
        if (statusRes.ok) {
          const s = await statusRes.json();
          setAiConfigured(Boolean(s.configured));
        }
        if (projRes.ok) {
          const p = await projRes.json();
          const list = p.projects || [];
          setProjects(list);
          if (!initialProjectId && list.length > 0) {
            setTargetProjectId(list[0]._id);
            setSummaryProjectId(list[0]._id);
          }
        }
      })
      .catch(() => {});
  }, [initialProjectId]);

  async function handleGenerateTasks(e) {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setGenerating(true);
    try {
      const selectedProj = projects.find((p) => p._id === targetProjectId);
      const res = await fetch("/api/ai/generate-tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectDescription,
          projectName: selectedProj?.name || "",
          taskCount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "MISSING_API_KEY") setAiConfigured(false);
        setError(data.error || "Failed to generate tasks.");
        return;
      }
      setGeneratedTasks(
        (data.tasks || []).map((t, idx) => ({
          ...t,
          id: `${Date.now()}-${idx}`,
          selected: true,
        }))
      );
    } catch {
      setError("Could not reach the AI assistant right now. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleSaveGeneratedTasks() {
    if (!targetProjectId) {
      setError("Please select a project to save tasks into.");
      return;
    }
    const chosen = generatedTasks.filter((t) => t.selected);
    if (chosen.length === 0) {
      setError("Select at least one generated task to save.");
      return;
    }

    setError("");
    setSavingTasks(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: targetProjectId,
          tasks: chosen.map((t) => ({
            title: t.title,
            description: t.description,
            priority: t.priority,
            dueDate: t.dueDate || null,
            status: "To Do",
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save tasks.");
        return;
      }
      setSuccessMsg(
        `Saved ${data.tasks?.length || chosen.length} tasks to your project.`
      );
      setGeneratedTasks([]);
      setProjectDescription("");
    } catch {
      setError("Network error while saving tasks.");
    } finally {
      setSavingTasks(false);
    }
  }

  async function handleSummarizeProject(e) {
    e.preventDefault();
    if (!summaryProjectId) {
      setError("Please select a project to summarize.");
      return;
    }
    setError("");
    setSummarizing(true);
    setSummaryResult(null);
    try {
      const res = await fetch("/api/ai/project-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: summaryProjectId }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "MISSING_API_KEY") setAiConfigured(false);
        setError(data.error || "Failed to summarize project.");
        return;
      }
      setSummaryResult(data);
    } catch {
      setError("Network error while summarizing project.");
    } finally {
      setSummarizing(false);
    }
  }

  const allSelected =
    generatedTasks.length > 0 && generatedTasks.every((t) => t.selected);

  return (
    <AppShell
      title="AI Assistant"
      subtitle="Turn rough ideas into team-ready tasks or generate project status summaries"
      actions={
        <span
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
            aiConfigured
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              aiConfigured ? "bg-emerald-500" : "bg-amber-500"
            }`}
          />
          {aiConfigured ? "Connected" : "API Key Needed"}
        </span>
      }
    >
      <div className="space-y-5">
        {/* Editorial Mode Header */}
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-200/90 bg-white p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-600">
              Smart Workspace
            </p>
            <h2 className="mt-1 text-base font-semibold text-zinc-950">
              {tab === "generator"
                ? "Draft sprint tasks from a brief"
                : "Executive project health summary"}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              {tab === "generator"
                ? "Describe what you're shipping, refine any task inline, and add directly to a project."
                : "Get a concise breakdown of completed work, open items, and overdue risks."}
            </p>
          </div>

          <div className="inline-flex shrink-0 rounded-lg bg-[#F6F5F1] p-1">
            <button
              type="button"
              onClick={() => setTab("generator")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
                tab === "generator"
                  ? "bg-white text-zinc-900 shadow-2xs"
                  : "text-zinc-500 hover:text-zinc-900"
              }`}
            >
              <Wand2 className="h-3.5 w-3.5" />
              Task Generator
            </button>
            <button
              type="button"
              onClick={() => setTab("summary")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
                tab === "summary"
                  ? "bg-white text-zinc-900 shadow-2xs"
                  : "text-zinc-500 hover:text-zinc-900"
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Project Summary
            </button>
          </div>
        </div>

        {!aiConfigured && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
            <div className="flex items-start gap-3">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="space-y-1 text-xs">
                <p className="font-semibold">
                  AI Assistant isn&apos;t connected yet
                </p>
                <p className="text-amber-800">
                  Add your AI API key in your environment configuration and
                  restart the server to enable task generation and summaries.
                </p>
              </div>
            </div>
          </div>
        )}

        <ErrorAlert message={error} onDismiss={() => setError("")} />

        {successMsg && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span className="font-medium">{successMsg}</span>
            </div>
            <Link
              href={`/projects/${targetProjectId}`}
              className="font-semibold text-emerald-700 underline"
            >
              View Project →
            </Link>
          </div>
        )}

        {/* Feature A: Task Generator */}
        {tab === "generator" && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <form
              onSubmit={handleGenerateTasks}
              className="space-y-4 rounded-xl border border-zinc-200/90 bg-white p-5 lg:col-span-5"
            >
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  Target Project
                </label>
                <select
                  value={targetProjectId}
                  onChange={(e) => setTargetProjectId(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-[#FBFBFA] px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                >
                  {projects.length === 0 ? (
                    <option value="">Create a project first</option>
                  ) : (
                    projects.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  Plan Size
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { count: 5, label: "5 Tasks" },
                    { count: 7, label: "7 Tasks" },
                    { count: 10, label: "10 Tasks" },
                  ].map((opt) => (
                    <button
                      key={opt.count}
                      type="button"
                      onClick={() => setTaskCount(opt.count)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                        taskCount === opt.count
                          ? "border-zinc-900 bg-zinc-900 text-white"
                          : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  Project Brief *
                </label>
                <textarea
                  rows={5}
                  required
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  placeholder="e.g., Launch a customer onboarding portal with email verification, interactive checklist, billing setup, and analytics..."
                  className="w-full rounded-lg border border-zinc-200 bg-[#FBFBFA] px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-medium text-zinc-400">
                  Quick templates
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SAMPLE_BRIEFS.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => setProjectDescription(sample.text)}
                      className="rounded-md border border-zinc-200 bg-[#F6F5F1] px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-200/70"
                    >
                      + {sample.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={generating}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 py-2.5 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60"
              >
                <Wand2 className="h-3.5 w-3.5" />
                {generating ? "Drafting Tasks..." : `Generate ${taskCount} Tasks`}
              </button>
            </form>

            <div className="rounded-xl border border-zinc-200/90 bg-white p-5 lg:col-span-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-900">
                    Review &amp; Edit Tasks
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Adjust titles, descriptions, priorities, or due dates before saving
                  </p>
                </div>
                {generatedTasks.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setGeneratedTasks((prev) =>
                          prev.map((x) => ({ ...x, selected: !allSelected }))
                        )
                      }
                      className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50"
                    >
                      {allSelected ? "Deselect All" : "Select All"}
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveGeneratedTasks}
                      disabled={savingTasks || projects.length === 0}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
                    >
                      <ListPlus className="h-3.5 w-3.5" />
                      {savingTasks
                        ? "Saving..."
                        : `Save (${
                            generatedTasks.filter((t) => t.selected).length
                          })`}
                    </button>
                  </div>
                )}
              </div>

              {generatedTasks.length === 0 ? (
                <div className="bg-paper-dots flex h-72 flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 p-6 text-center">
                  <Sparkles className="mb-2.5 h-5 w-5 text-zinc-400" />
                  <p className="text-sm font-medium text-zinc-700">
                    Ready when you are
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-zinc-500">
                    Pick a quick brief or write your own on the left to preview
                    editable tasks here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {generatedTasks.map((t, index) => (
                    <div
                      key={t.id}
                      className={`rounded-lg border p-3.5 transition ${
                        t.selected
                          ? "border-zinc-300 bg-[#FBFBFA]"
                          : "border-zinc-200 bg-white opacity-55"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={t.selected}
                          onChange={(e) =>
                            setGeneratedTasks((prev) =>
                              prev.map((x) =>
                                x.id === t.id
                                  ? { ...x, selected: e.target.checked }
                                  : x
                              )
                            )
                          }
                          className="mt-1.5 h-4 w-4 rounded border-zinc-300 text-zinc-900"
                        />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] text-zinc-400">
                              #{index + 1}
                            </span>
                            <input
                              type="text"
                              value={t.title}
                              onChange={(e) =>
                                setGeneratedTasks((prev) =>
                                  prev.map((x) =>
                                    x.id === t.id
                                      ? { ...x, title: e.target.value }
                                      : x
                                  )
                                )
                              }
                              className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-sm font-medium text-zinc-900 focus:border-zinc-300 focus:bg-white focus:outline-none"
                            />
                          </div>
                          <textarea
                            rows={2}
                            value={t.description}
                            onChange={(e) =>
                              setGeneratedTasks((prev) =>
                                prev.map((x) =>
                                  x.id === t.id
                                    ? { ...x, description: e.target.value }
                                    : x
                                )
                              )
                            }
                            className="w-full resize-none rounded border border-transparent bg-transparent px-1 py-0.5 text-xs leading-relaxed text-zinc-600 focus:border-zinc-300 focus:bg-white focus:outline-none"
                          />
                          <div className="flex flex-wrap items-center gap-2.5 px-1">
                            <select
                              value={t.priority}
                              onChange={(e) =>
                                setGeneratedTasks((prev) =>
                                  prev.map((x) =>
                                    x.id === t.id
                                      ? { ...x, priority: e.target.value }
                                      : x
                                  )
                                )
                              }
                              className="rounded border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-700"
                            >
                              <option value="Low">Low</option>
                              <option value="Medium">Medium</option>
                              <option value="High">High</option>
                            </select>
                            <PriorityBadge priority={t.priority} />
                            <input
                              type="date"
                              value={t.dueDate || ""}
                              onChange={(e) =>
                                setGeneratedTasks((prev) =>
                                  prev.map((x) =>
                                    x.id === t.id
                                      ? { ...x, dueDate: e.target.value }
                                      : x
                                  )
                                )
                              }
                              className="rounded border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-700"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Feature B: Project Summary */}
        {tab === "summary" && (
          <div className="space-y-5">
            <form
              onSubmit={handleSummarizeProject}
              className="flex flex-col gap-3 rounded-xl border border-zinc-200/90 bg-white p-4 sm:flex-row sm:items-end"
            >
              <div className="flex-1">
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  Select Project
                </label>
                <select
                  value={summaryProjectId}
                  onChange={(e) => setSummaryProjectId(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-[#FBFBFA] px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                >
                  {projects.length === 0 ? (
                    <option value="">No projects available</option>
                  ) : (
                    projects.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <button
                type="submit"
                disabled={summarizing || projects.length === 0}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-900 px-5 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {summarizing ? "Analyzing..." : "Analyze Project"}
              </button>
            </form>

            {summaryResult && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {[
                    { label: "Total", val: summaryResult.metrics.totalTasks },
                    { label: "Completed", val: summaryResult.metrics.completedCount },
                    { label: "In Progress", val: summaryResult.metrics.inProgressCount },
                    { label: "To Do", val: summaryResult.metrics.todoCount },
                    {
                      label: "Overdue",
                      val: summaryResult.metrics.overdueCount,
                      danger: summaryResult.metrics.overdueCount > 0,
                    },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl border border-zinc-200/90 bg-white p-4"
                    >
                      <p className="text-[11px] font-medium text-zinc-500">
                        {m.label}
                      </p>
                      <p
                        className={`mt-1 font-mono text-xl font-semibold ${
                          m.danger ? "text-rose-600" : "text-zinc-950"
                        }`}
                      >
                        {m.val}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-zinc-200/90 bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-zinc-950">
                      Executive Summary — {summaryResult.metrics.projectName}
                    </h3>
                    <span className="rounded-md bg-[#F6F5F1] px-2.5 py-1 font-mono text-xs font-semibold text-zinc-800">
                      {summaryResult.metrics.progress}% Complete
                    </span>
                  </div>

                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full rounded-full bg-zinc-900"
                      style={{ width: `${summaryResult.metrics.progress}%` }}
                    />
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-zinc-700">
                    {summaryResult.analysis.executiveSummary}
                  </p>

                  <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-lg border border-emerald-200/70 bg-emerald-50/50 p-4">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-900">
                        Completed Work
                      </h4>
                      <p className="mt-1.5 text-sm leading-relaxed text-emerald-950">
                        {summaryResult.analysis.completedSummary}
                      </p>
                    </div>
                    <div className="rounded-lg border border-sky-200/70 bg-sky-50/50 p-4">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-sky-900">
                        Pending Work
                      </h4>
                      <p className="mt-1.5 text-sm leading-relaxed text-sky-950">
                        {summaryResult.analysis.pendingSummary}
                      </p>
                    </div>
                  </div>

                  {summaryResult.analysis.overdueAlerts?.length > 0 && (
                    <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50/60 p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-900">
                        <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                        Overdue Risks
                      </div>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-rose-900">
                        {summaryResult.analysis.overdueAlerts.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="mt-4 rounded-lg border border-zinc-200 bg-[#F6F5F1] p-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-700">
                      Recommended Next Actions
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-sm text-zinc-800">
                      {(summaryResult.analysis.nextActions || []).map(
                        (action, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                            <span>{action}</span>
                          </li>
                        )
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function AiAssistantPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FBFBFA]" />}>
      <AiAssistantContent />
    </Suspense>
  );
}
