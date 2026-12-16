"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Trash2, UserPlus, Users } from "lucide-react";
import AppShell from "@/components/AppShell";
import { Avatar, ErrorAlert, LoadingSkeleton } from "@/components/Badges";

export default function TeamPage() {
  const [workload, setWorkload] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [role, setRole] = useState("member");
  const [adding, setAdding] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/analytics")
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load team workload.");
        return res.json();
      })
      .then((data) => {
        if (active) {
          setWorkload(data.memberWorkload || []);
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
  }, [refreshTick]);

  async function handleInvite(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    setAdding(true);
    try {
      const res = await fetch("/api/workspace/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          role,
          jobTitle: jobTitle || "Team Member",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to add member.");
        return;
      }
      setName("");
      setEmail("");
      setJobTitle("");
      setNotice(`Added ${data.member.name} to the workspace.`);
      setRefreshTick((t) => t + 1);
    } catch {
      setError("Network error while adding member.");
    } finally {
      setAdding(false);
    }
  }

  async function handleRemove(id) {
    if (!window.confirm("Remove this member from the workspace?")) return;
    const res = await fetch(`/api/workspace/members/${id}`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Failed to remove member.");
      return;
    }
    setWorkload((prev) => prev.filter((m) => m._id !== id));
  }

  const activeCount = workload.filter((m) => m.status === "active").length;
  const totalAssigned = workload.reduce((sum, m) => sum + m.total, 0);

  return (
    <AppShell
      title="Team & Workload"
      subtitle="See member capacity, task distribution, and invite collaborators"
    >
      <div className="space-y-5">
        <ErrorAlert message={error} onDismiss={() => setError("")} />
        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>{notice}</span>
          </div>
        )}

        {/* Summary Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-200/90 bg-white px-4 py-3">
            <p className="text-[11px] font-medium text-zinc-500">
              Total Members
            </p>
            <p className="mt-1 font-mono text-xl font-semibold text-zinc-950">
              {workload.length}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200/90 bg-white px-4 py-3">
            <p className="text-[11px] font-medium text-zinc-500">Active</p>
            <p className="mt-1 font-mono text-xl font-semibold text-emerald-700">
              {activeCount}
            </p>
          </div>
          <div className="col-span-2 rounded-xl border border-zinc-200/90 bg-white px-4 py-3 sm:col-span-1">
            <p className="text-[11px] font-medium text-zinc-500">
              Assigned Tasks
            </p>
            <p className="mt-1 font-mono text-xl font-semibold text-zinc-950">
              {totalAssigned}
            </p>
          </div>
        </div>

        {/* Invite Form */}
        <form
          onSubmit={handleInvite}
          className="grid grid-cols-1 gap-2.5 rounded-xl border border-zinc-200/90 bg-white p-4 sm:grid-cols-5"
        >
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Teammate name"
            className="rounded-lg border border-zinc-200 bg-[#FBFBFA] px-3 py-2 text-sm focus:border-zinc-900 focus:bg-white focus:outline-none"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="teammate@company.com"
            className="rounded-lg border border-zinc-200 bg-[#FBFBFA] px-3 py-2 text-sm focus:border-zinc-900 focus:bg-white focus:outline-none"
          />
          <input
            type="text"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="Role / Title (optional)"
            className="rounded-lg border border-zinc-200 bg-[#FBFBFA] px-3 py-2 text-sm focus:border-zinc-900 focus:bg-white focus:outline-none"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded-lg border border-zinc-200 bg-[#FBFBFA] px-3 py-2 text-sm focus:border-zinc-900 focus:bg-white focus:outline-none"
          >
            <option value="member">Member</option>
            <option value="admin">Admin</option>
          </select>
          <button
            type="submit"
            disabled={adding}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
          >
            <UserPlus className="h-3.5 w-3.5" />
            {adding ? "Adding..." : "Invite Member"}
          </button>
        </form>

        {/* Workload Cards */}
        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {workload.map((m) => (
              <div
                key={m._id}
                className="flex flex-col justify-between rounded-xl border border-zinc-200/90 bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <Avatar name={m.name} color={m.avatarColor} size="lg" />
                      <div>
                        <h3 className="text-sm font-semibold text-zinc-900">
                          {m.name}
                        </h3>
                        <p className="text-xs text-zinc-500">{m.jobTitle}</p>
                        <p className="text-[11px] text-zinc-400">{m.email}</p>
                      </div>
                    </div>
                    {m.role !== "owner" && (
                      <button
                        type="button"
                        onClick={() => handleRemove(m._id)}
                        className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Remove member"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <span className="rounded border border-zinc-200 bg-[#F6F5F1] px-2 py-0.5 text-[11px] font-medium capitalize text-zinc-700">
                      {m.role}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                        m.status === "active"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                </div>

                <div className="mt-5 border-t border-zinc-100 pt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="text-zinc-500">Task Completion</span>
                    <span className="font-mono font-semibold text-zinc-900">
                      {m.completed}/{m.total} ({m.completionRate}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full rounded-full bg-zinc-900"
                      style={{ width: `${m.completionRate}%` }}
                    />
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-[#FBFBFA] py-1.5">
                      <p className="font-mono text-sm font-semibold text-zinc-900">
                        {m.todo}
                      </p>
                      <p className="text-[10px] text-zinc-400">To Do</p>
                    </div>
                    <div className="rounded-lg bg-[#FBFBFA] py-1.5">
                      <p className="font-mono text-sm font-semibold text-sky-700">
                        {m.inProgress}
                      </p>
                      <p className="text-[10px] text-zinc-400">Active</p>
                    </div>
                    <div className="rounded-lg bg-[#FBFBFA] py-1.5">
                      <p
                        className={`font-mono text-sm font-semibold ${
                          m.overdue > 0 ? "text-rose-600" : "text-zinc-900"
                        }`}
                      >
                        {m.overdue}
                      </p>
                      <p className="text-[10px] text-zinc-400">Overdue</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
