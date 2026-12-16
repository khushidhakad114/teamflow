"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Database,
  KeyRound,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import { Avatar, ErrorAlert, LoadingSkeleton } from "@/components/Badges";

const AVATAR_COLORS = ["#18181b", "#e11d48", "#0284c7", "#059669", "#d97706"];

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Profile
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [avatarColor, setAvatarColor] = useState("#18181b");
  const [savingProfile, setSavingProfile] = useState(false);

  // Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  // Workspace & Members
  const [workspaceName, setWorkspaceName] = useState("");
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [members, setMembers] = useState([]);
  const [memberName, setMemberName] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState("member");
  const [memberJobTitle, setMemberJobTitle] = useState("");
  const [addingMember, setAddingMember] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    async function fetchSettings() {
      try {
        const [meRes, memRes] = await Promise.all([
          fetch("/api/auth/me"),
          fetch("/api/workspace/members"),
        ]);
        if (!meRes.ok) throw new Error("Failed to load user profile.");
        const me = await meRes.json();
        const mem = memRes.ok ? await memRes.json() : { members: [] };

        if (active) {
          setName(me.user?.name || "");
          setEmail(me.user?.email || "");
          setJobTitle(me.user?.jobTitle || "");
          setAvatarColor(me.user?.avatarColor || "#18181b");
          setWorkspaceName(me.workspace?.name || "");
          setMembers(mem.members || []);
          setError("");
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchSettings();
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const loadSettings = () => setRefreshTick((t) => t + 1);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, jobTitle, avatarColor }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update profile.");
        return;
      }
      setNotice("Profile updated successfully.");
      loadSettings();
    } catch {
      setError("Network error while updating profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    setSavingPassword(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update password.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setNotice("Password updated successfully.");
    } catch {
      setError("Network error while changing password.");
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleRenameWorkspace(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    const res = await fetch("/api/workspace/members", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "rename", name: workspaceName }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to rename workspace.");
      return;
    }
    setNotice("Workspace renamed. Reloading...");
    window.location.reload();
  }

  async function handleCreateWorkspace(e) {
    e.preventDefault();
    if (!newWorkspaceName.trim()) return;
    setError("");
    const res = await fetch("/api/workspace/members", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_workspace",
        name: newWorkspaceName,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to create workspace.");
      return;
    }
    window.location.reload();
  }

  async function handleAddMember(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    setAddingMember(true);
    try {
      const res = await fetch("/api/workspace/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: memberName,
          email: memberEmail,
          role: memberRole,
          jobTitle: memberJobTitle || "Team Member",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to add member.");
        return;
      }
      setMemberName("");
      setMemberEmail("");
      setMemberJobTitle("");
      setNotice(`Added ${data.member.name} to the workspace.`);
      loadSettings();
    } catch {
      setError("Network error while adding member.");
    } finally {
      setAddingMember(false);
    }
  }

  async function handleRemoveMember(id) {
    if (!window.confirm("Remove this member from the workspace?")) return;
    const res = await fetch(`/api/workspace/members/${id}`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Failed to remove member.");
      return;
    }
    setMembers((prev) => prev.filter((m) => m._id !== id));
  }

  async function handleLoadSampleData() {
    setError("");
    setNotice("");
    setSeeding(true);
    try {
      const res = await fetch("/api/workspace/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not load sample workspace data.");
        return;
      }
      setNotice(data.message || "Sample projects and tasks loaded.");
      loadSettings();
    } catch {
      setError("Network error while loading sample data.");
    } finally {
      setSeeding(false);
    }
  }

  return (
    <AppShell
      title="Settings"
      subtitle="Manage your profile, account security, workspace, and team"
    >
      <div className="space-y-5">
        <ErrorAlert message={error} onDismiss={() => setError("")} />
        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>{notice}</span>
          </div>
        )}

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Profile Card */}
            <form
              onSubmit={handleSaveProfile}
              className="space-y-4 rounded-xl border border-zinc-200/90 bg-white p-6 lg:col-span-6"
            >
              <div className="flex items-center gap-3 border-b border-zinc-100 pb-4">
                <Avatar name={name} color={avatarColor} size="lg" />
                <div>
                  <h2 className="text-sm font-semibold text-zinc-900">
                    {name || "Your Profile"}
                  </h2>
                  <p className="text-xs text-zinc-500">{email}</p>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-[#FBFBFA] px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  Role / Job Title
                </label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-[#FBFBFA] px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  Avatar Color
                </label>
                <div className="flex items-center gap-2">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAvatarColor(c)}
                      className={`h-7 w-7 rounded-full transition-transform ${
                        avatarColor === c
                          ? "scale-110 ring-2 ring-zinc-900 ring-offset-2"
                          : ""
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
              >
                {savingProfile ? "Saving..." : "Save Profile"}
              </button>
            </form>

            {/* Security & Workspace */}
            <div className="space-y-5 lg:col-span-6">
              <form
                onSubmit={handleChangePassword}
                className="space-y-4 rounded-xl border border-zinc-200/90 bg-white p-6"
              >
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-zinc-500" />
                  <h2 className="text-sm font-semibold text-zinc-900">
                    Change Password
                  </h2>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Current password"
                    className="rounded-lg border border-zinc-200 bg-[#FBFBFA] px-3 py-2 text-sm focus:border-zinc-900 focus:bg-white focus:outline-none"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 6 chars)"
                    className="rounded-lg border border-zinc-200 bg-[#FBFBFA] px-3 py-2 text-sm focus:border-zinc-900 focus:bg-white focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
                >
                  {savingPassword ? "Updating..." : "Update Password"}
                </button>
              </form>

              <div className="space-y-3.5 rounded-xl border border-zinc-200/90 bg-white p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-zinc-500" />
                    <h2 className="text-sm font-semibold text-zinc-900">
                      Workspaces
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={handleLoadSampleData}
                    disabled={seeding}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-[#F6F5F1] px-2.5 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-200/70 disabled:opacity-60"
                  >
                    <Database className="h-3.5 w-3.5 text-zinc-600" />
                    {seeding ? "Loading..." : "Load Sample Data"}
                  </button>
                </div>

                <form onSubmit={handleRenameWorkspace} className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    className="flex-1 rounded-lg border border-zinc-200 bg-[#FBFBFA] px-3 py-2 text-sm focus:border-zinc-900 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg border border-zinc-200 px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                  >
                    Rename
                  </button>
                </form>

                <form
                  onSubmit={handleCreateWorkspace}
                  className="flex gap-2 border-t border-zinc-100 pt-3"
                >
                  <input
                    type="text"
                    value={newWorkspaceName}
                    onChange={(e) => setNewWorkspaceName(e.target.value)}
                    placeholder="New workspace name..."
                    className="flex-1 rounded-lg border border-zinc-200 bg-[#FBFBFA] px-3 py-2 text-sm focus:border-zinc-900 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Create
                  </button>
                </form>
              </div>
            </div>

            {/* Workspace Members */}
            <div className="rounded-xl border border-zinc-200/90 bg-white p-6 lg:col-span-12">
              <div className="mb-4 flex items-center gap-2">
                <Users className="h-4 w-4 text-zinc-500" />
                <h2 className="text-sm font-semibold text-zinc-900">
                  Team Members ({members.length})
                </h2>
              </div>

              <form
                onSubmit={handleAddMember}
                className="mb-5 grid grid-cols-1 gap-2.5 rounded-xl border border-zinc-200/80 bg-[#F6F5F1] p-3.5 sm:grid-cols-5"
              >
                <input
                  type="text"
                  required
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Teammate name"
                  className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm focus:border-zinc-900 focus:outline-none"
                />
                <input
                  type="email"
                  required
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="teammate@company.com"
                  className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm focus:border-zinc-900 focus:outline-none"
                />
                <input
                  type="text"
                  value={memberJobTitle}
                  onChange={(e) => setMemberJobTitle(e.target.value)}
                  placeholder="Job title (optional)"
                  className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm focus:border-zinc-900 focus:outline-none"
                />
                <select
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value)}
                  className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm focus:border-zinc-900 focus:outline-none"
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>
                <button
                  type="submit"
                  disabled={addingMember}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  {addingMember ? "Adding..." : "Add Member"}
                </button>
              </form>

              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {members.map((m) => (
                  <div
                    key={m._id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200/80 bg-[#FBFBFA] p-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <Avatar name={m.name} color={m.avatarColor} />
                      <div>
                        <p className="text-sm font-medium text-zinc-900">
                          {m.name}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {m.email} • {m.jobTitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium capitalize text-zinc-600">
                        {m.role}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                          m.status === "active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {m.status}
                      </span>
                      {m.role !== "owner" && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(m._id)}
                          className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Remove member"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
