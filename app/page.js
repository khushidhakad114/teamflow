import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  Kanban,
  Layers,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { getAuthContext } from "@/lib/auth";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    icon: FolderKanban,
    title: "Structured Project Tracking",
    description:
      "Keep initiatives organized with target dates, clear ownership, status tags, and live completion metrics.",
  },
  {
    icon: Kanban,
    title: "Visual Task Board",
    description:
      "Move work effortlessly across To Do, In Progress, and Completed columns with instant team synchronization.",
  },
  {
    icon: Sparkles,
    title: "Smart AI Assistant",
    description:
      "Turn a quick project brief into structured, team-ready tasks or generate clear standup summaries in seconds.",
  },
  {
    icon: Activity,
    title: "Live Activity Audit Trail",
    description:
      "Every new project, task assignment, deadline update, and completion is recorded cleanly in one feed.",
  },
  {
    icon: Users,
    title: "Workspace Collaboration",
    description:
      "Invite teammates into shared workspaces, assign ownership, and focus on what matters in My Tasks.",
  },
  {
    icon: ShieldCheck,
    title: "Workspace-Scoped Security",
    description:
      "Session-based authentication and strict workspace isolation keep your team’s projects private.",
  },
];

const WORKFLOW = [
  {
    num: "01",
    title: "Set up your workspace",
    desc: "Invite your team, organize active projects, and define target delivery dates.",
  },
  {
    num: "02",
    title: "Break down goals with AI",
    desc: "Write a short brief and review a tailored list of prioritized tasks before saving.",
  },
  {
    num: "03",
    title: "Ship across board stages",
    desc: "Track progress visually, catch overdue items early, and share crisp status updates.",
  },
];

export default async function LandingPage() {
  const ctx = await getAuthContext().catch(() => null);
  const isLoggedIn = Boolean(ctx?.user);

  return (
    <div className="min-h-screen bg-[#FBFBFA] text-zinc-900">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-[#FBFBFA]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-white">
              <Layers className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold tracking-tight text-zinc-900">
              TeamFlow
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-zinc-500 md:flex">
            <a href="#preview" className="transition hover:text-zinc-900">
              Workspace
            </a>
            <a href="#workflow" className="transition hover:text-zinc-900">
              Workflow
            </a>
            <a href="#features" className="transition hover:text-zinc-900">
              Capabilities
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 sm:text-sm"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-paper-dots border-b border-zinc-200/80 pb-20 pt-14 sm:pt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-600 shadow-2xs">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
              Calm project planning for modern teams
            </span>
            <h1 className="mt-5 text-4xl font-semibold tracking-[-0.03em] text-zinc-950 sm:text-6xl sm:leading-[1.08]">
              Write, plan, and ship projects together.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-zinc-600 sm:text-lg">
              TeamFlow brings your projects, visual task boards, team updates,
              and smart AI planning into one uncluttered, editorial workspace.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={isLoggedIn ? "/dashboard" : "/signup"}
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800"
              >
                {isLoggedIn ? "Go to Workspace" : "Create Free Workspace"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={isLoggedIn ? "/ai" : "/login"}
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-5 py-3 text-sm font-medium text-zinc-800 shadow-2xs transition hover:bg-zinc-50"
              >
                {isLoggedIn ? "Open AI Assistant" : "Sign In"}
              </Link>
            </div>
          </div>

          {/* Light Editorial App Preview */}
          <div
            id="preview"
            className="mx-auto mt-14 max-w-5xl overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-xl shadow-zinc-200/70"
          >
            {/* Window Bar */}
            <div className="flex items-center justify-between border-b border-zinc-200/80 bg-[#F6F5F1] px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
                <span className="ml-3 rounded-md border border-zinc-200 bg-white px-2.5 py-0.5 font-mono text-[11px] text-zinc-500">
                  teamflow / product-launch
                </span>
              </div>
              <span className="hidden items-center gap-1.5 text-[11px] font-medium text-emerald-700 sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Synced in real time
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Mock Light Sidebar */}
              <div className="hidden border-r border-zinc-200/80 bg-[#F6F5F1] p-4 md:col-span-3 md:block">
                <div className="mb-4 flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded bg-rose-500 text-[10px] font-bold text-white">
                    A
                  </span>
                  <span className="text-xs font-semibold text-zinc-900">
                    Acme Studio
                  </span>
                </div>
                <div className="space-y-1 text-xs">
                  {[
                    { icon: LayoutDashboard, label: "Dashboard", active: true },
                    { icon: FolderKanban, label: "Projects", active: false },
                    { icon: Kanban, label: "Task Board", active: false },
                    { icon: Sparkles, label: "AI Assistant", active: false },
                  ].map((item) => {
                    const NavIcon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 font-medium ${
                          item.active
                            ? "border border-zinc-200/80 bg-white text-zinc-900 shadow-2xs"
                            : "text-zinc-500"
                        }`}
                      >
                        <NavIcon className="h-3.5 w-3.5" />
                        <span>{item.label}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-6 rounded-lg border border-zinc-200/80 bg-white p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-900">
                    <Sparkles className="h-3 w-3 text-rose-500" />
                    AI Task Planner
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
                    6 tasks drafted for Q2 Onboarding Portal.
                  </p>
                </div>
              </div>

              {/* Mock Editorial Workspace Content */}
              <div className="bg-white p-5 sm:p-6 md:col-span-9">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: "Active Projects", val: "6", note: "2 due soon" },
                    { label: "Completed", val: "42", note: "78% velocity" },
                    { label: "In Progress", val: "11", note: "On track" },
                    { label: "Overdue", val: "0", note: "All clear" },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="rounded-xl border border-zinc-200/80 bg-[#FBFBFA] p-3"
                    >
                      <p className="text-[11px] font-medium text-zinc-500">
                        {s.label}
                      </p>
                      <p className="mt-1 font-mono text-xl font-semibold text-zinc-900">
                        {s.val}
                      </p>
                      <p className="mt-0.5 text-[10px] text-zinc-400">
                        {s.note}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    {
                      col: "To Do",
                      dot: "bg-zinc-400",
                      title: "Write onboarding checklist copy",
                      tag: "Medium",
                      tagStyle: "bg-amber-50 text-amber-800 border-amber-200",
                    },
                    {
                      col: "In Progress",
                      dot: "bg-sky-500",
                      title: "Polish task board transitions",
                      tag: "High",
                      tagStyle: "bg-rose-50 text-rose-700 border-rose-200",
                    },
                    {
                      col: "Completed",
                      dot: "bg-emerald-600",
                      title: "Launch workspace team invites",
                      tag: "Low",
                      tagStyle: "bg-zinc-100 text-zinc-600 border-zinc-200",
                    },
                  ].map((col) => (
                    <div
                      key={col.col}
                      className="rounded-xl border border-zinc-200/70 bg-[#F6F5F1] p-3"
                    >
                      <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-zinc-700">
                        <span className={`h-2 w-2 rounded-full ${col.dot}`} />
                        {col.col}
                      </div>
                      <div className="rounded-lg border border-zinc-200/80 bg-white p-3 shadow-2xs">
                        <span
                          className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-medium ${col.tagStyle}`}
                        >
                          {col.tag}
                        </span>
                        <p className="mt-2 text-xs font-medium text-zinc-900">
                          {col.title}
                        </p>
                        <div className="mt-2.5 flex items-center gap-1.5 text-[10px] text-zinc-400">
                          <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                          Updated just now
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="border-b border-zinc-200/80 bg-[#F6F5F1] py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {WORKFLOW.map((item) => (
              <div
                key={item.num}
                className="rounded-xl border border-zinc-200/90 bg-white p-6"
              >
                <span className="font-mono text-xs font-semibold text-rose-600">
                  {item.num}
                </span>
                <h3 className="mt-2.5 text-base font-semibold text-zinc-900">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section id="features" className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">
              Capabilities
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-950">
              Built for teams that value clarity
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-zinc-600">
              Everything you need to run projects smoothly—without noisy menus
              or cluttered dashboards.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-xl border border-zinc-200/90 bg-white p-6 transition hover:border-zinc-300"
                >
                  <div className="mb-4 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-[#F6F5F1] text-zinc-800">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-zinc-900">
                    {f.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
                    {f.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-200 bg-[#F6F5F1] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
            <Layers className="h-4 w-4" />
            TeamFlow
          </div>
          <p className="text-xs text-zinc-500">
            TeamFlow — Calm, structured project &amp; task management.
          </p>
        </div>
      </footer>
    </div>
  );
}
