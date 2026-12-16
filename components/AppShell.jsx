"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Calendar,
  CheckSquare,
  ChevronDown,
  FileText,
  FolderKanban,
  Kanban,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { Avatar } from "@/components/Badges";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/kanban", label: "Task Board", icon: Kanban },
  { href: "/tasks", label: "My Tasks", icon: CheckSquare },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/docs", label: "Team Docs", icon: FileText },
  { href: "/team", label: "Team & Workload", icon: Users },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/ai", label: "AI Assistant", icon: Sparkles },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function AppShell({ children, title, subtitle, actions }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sessionData, setSessionData] = useState(null);
  const [switchingWs, setSwitchingWs] = useState(false);

  // Command search state
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [cmdResults, setCmdResults] = useState({
    projects: [],
    tasks: [],
    docs: [],
  });

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((res) => {
        if (res.status === 401) {
          router.push("/login");
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (active && data?.user) {
          setSessionData(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    function onKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!cmdOpen) return;
    let active = true;
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(cmdQuery)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (active && d) setCmdResults(d);
        })
        .catch(() => {});
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [cmdOpen, cmdQuery]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function handleWorkspaceSwitch(workspaceId) {
    if (!workspaceId || workspaceId === sessionData?.workspace?._id) return;
    setSwitchingWs(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activeWorkspaceId: workspaceId }),
      });
      if (res.ok) {
        window.location.reload();
      }
    } finally {
      setSwitchingWs(false);
    }
  }

  const user = sessionData?.user;
  const workspace = sessionData?.workspace;
  const workspaces = sessionData?.workspaces || [];
  const wsInitial = (workspace?.name || "T").trim().charAt(0).toUpperCase();

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-zinc-200/80 bg-[#F6F5F1] text-zinc-700">
      {/* Brand */}
      <div className="flex h-14 items-center justify-between px-4">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 text-white">
            <Layers className="h-3.5 w-3.5" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-zinc-900">
            TeamFlow
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-200/70 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Workspace Selector & Quick Search */}
      <div className="space-y-2 px-3 pb-3">
        <div className="relative flex items-center gap-2 rounded-lg border border-zinc-200/90 bg-white px-2.5 py-1.5 shadow-2xs">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-rose-500 text-[11px] font-semibold text-white">
            {wsInitial}
          </span>
          <select
            value={workspace?._id || ""}
            disabled={switchingWs || workspaces.length === 0}
            onChange={(e) => handleWorkspaceSwitch(e.target.value)}
            className="w-full appearance-none bg-transparent pr-5 text-xs font-semibold text-zinc-800 focus:outline-none"
          >
            {workspaces.length === 0 ? (
              <option value="">Loading workspace...</option>
            ) : (
              workspaces.map((ws) => (
                <option key={ws._id} value={ws._id}>
                  {ws.name}
                </option>
              ))
            )}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-zinc-400" />
        </div>

        <button
          type="button"
          onClick={() => setCmdOpen(true)}
          className="flex w-full items-center justify-between rounded-lg border border-zinc-200/80 bg-white/80 px-2.5 py-1.5 text-xs text-zinc-500 transition hover:border-zinc-300 hover:text-zinc-800"
        >
          <span className="flex items-center gap-1.5">
            <Search className="h-3.5 w-3.5" />
            Quick Search
          </span>
          <kbd className="rounded border border-zinc-200 bg-[#F6F5F1] px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-1">
        <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`group flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition ${
                active
                  ? "border border-zinc-200/80 bg-white text-zinc-950 shadow-2xs"
                  : "border border-transparent text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-900"
              }`}
            >
              <Icon
                className={`h-4 w-4 ${
                  active
                    ? "text-zinc-900"
                    : "text-zinc-400 group-hover:text-zinc-700"
                }`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* AI Note Card */}
      {pathname !== "/ai" && (
        <div className="px-3 pb-3 pt-2">
          <Link
            href="/ai"
            className="block rounded-xl border border-zinc-200/80 bg-white p-3 transition hover:border-zinc-300"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-900">
              <Sparkles className="h-3.5 w-3.5 text-rose-500" />
              AI Task Planner
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
              Turn rough project briefs into structured tasks.
            </p>
          </Link>
        </div>
      )}

      {/* User Footer */}
      <div className="border-t border-zinc-200/80 p-3">
        <div className="flex items-center justify-between gap-2 rounded-lg px-1.5 py-1">
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar
              name={user?.name || "Member"}
              color={user?.avatarColor || "#18181b"}
              size="sm"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-zinc-900">
                {user?.name || "Loading..."}
              </p>
              <p className="truncate text-[11px] text-zinc-500">
                {user?.jobTitle || user?.email || ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className="rounded-md p-1.5 text-zinc-400 transition hover:bg-zinc-200/60 hover:text-rose-600"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FBFBFA]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-zinc-950/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-60 max-w-[80vw]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Command Search Palette */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-zinc-950/30 px-4 pt-20 backdrop-blur-xs"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 border-b border-zinc-200/80 px-4 py-3">
              <Search className="h-4 w-4 text-zinc-400" />
              <input
                type="text"
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Search projects, tasks, docs, or jump to a page..."
                className="w-full text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="rounded border border-zinc-200 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500"
              >
                ESC
              </button>
            </div>

            <div className="max-h-96 space-y-4 overflow-y-auto p-4 text-xs">
              <div>
                <p className="mb-1.5 font-semibold uppercase tracking-wider text-zinc-400">
                  Pages
                </p>
                <div className="grid grid-cols-2 gap-1">
                  {NAV_ITEMS.filter((n) =>
                    n.label.toLowerCase().includes(cmdQuery.toLowerCase())
                  ).map((n) => {
                    const Icon = n.icon;
                    return (
                      <Link
                        key={n.href}
                        href={n.href}
                        onClick={() => setCmdOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 font-medium text-zinc-700 hover:bg-[#F6F5F1] hover:text-zinc-950"
                      >
                        <Icon className="h-3.5 w-3.5 text-zinc-400" />
                        {n.label}
                      </Link>
                    );
                  })}
                </div>
              </div>

              {cmdResults.projects?.length > 0 && (
                <div>
                  <p className="mb-1.5 font-semibold uppercase tracking-wider text-zinc-400">
                    Projects
                  </p>
                  <div className="space-y-1">
                    {cmdResults.projects.map((p) => (
                      <Link
                        key={p._id}
                        href={`/projects/${p._id}`}
                        onClick={() => setCmdOpen(false)}
                        className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-zinc-800 hover:bg-[#F6F5F1]"
                      >
                        <span className="flex items-center gap-2 font-medium">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: p.color || "#18181b" }}
                          />
                          {p.name}
                        </span>
                        <span className="text-[11px] text-zinc-400">
                          {p.status}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {cmdResults.tasks?.length > 0 && (
                <div>
                  <p className="mb-1.5 font-semibold uppercase tracking-wider text-zinc-400">
                    Tasks
                  </p>
                  <div className="space-y-1">
                    {cmdResults.tasks.map((t) => (
                      <Link
                        key={t._id}
                        href="/tasks"
                        onClick={() => setCmdOpen(false)}
                        className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-zinc-800 hover:bg-[#F6F5F1]"
                      >
                        <span className="truncate font-medium">{t.title}</span>
                        <span className="ml-2 shrink-0 text-[11px] text-zinc-400">
                          {t.status}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {cmdResults.docs?.length > 0 && (
                <div>
                  <p className="mb-1.5 font-semibold uppercase tracking-wider text-zinc-400">
                    Team Docs
                  </p>
                  <div className="space-y-1">
                    {cmdResults.docs.map((d) => (
                      <Link
                        key={d._id}
                        href="/docs"
                        onClick={() => setCmdOpen(false)}
                        className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-zinc-800 hover:bg-[#F6F5F1]"
                      >
                        <span className="truncate font-medium">{d.title}</span>
                        <span className="text-[11px] text-zinc-400">
                          {d.category}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col lg:pl-60">
        <header className="sticky top-0 z-20 border-b border-zinc-200/80 bg-[#FBFBFA]/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-600 hover:bg-zinc-100 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-semibold tracking-tight text-zinc-900">
                    {title}
                  </h1>
                  {workspace?.name && (
                    <span className="hidden rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-500 sm:inline-flex">
                      {workspace.name}
                    </span>
                  )}
                </div>
                {subtitle && (
                  <p className="text-xs text-zinc-500">{subtitle}</p>
                )}
              </div>
            </div>
            {actions && (
              <div className="flex flex-wrap items-center gap-2">{actions}</div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
