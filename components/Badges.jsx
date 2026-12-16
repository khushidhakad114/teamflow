"use client";

import { AlertCircle, CheckCircle2, Clock, Loader2 } from "lucide-react";

export function Avatar({ name = "User", color = "#18181b", size = "md" }) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

  const sizeClass =
    size === "sm"
      ? "h-6 w-6 text-[10px]"
      : size === "lg"
      ? "h-11 w-11 text-sm"
      : "h-7 w-7 text-[11px]";

  return (
    <span
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white`}
      style={{ backgroundColor: color || "#18181b" }}
      title={name}
    >
      {initials || "U"}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const styles = {
    High: "bg-rose-50 text-rose-700 border-rose-200/80",
    Medium: "bg-amber-50 text-amber-800 border-amber-200/80",
    Low: "bg-zinc-100 text-zinc-600 border-zinc-200/80",
  };
  const dots = {
    High: "bg-rose-500",
    Medium: "bg-amber-500",
    Low: "bg-zinc-400",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
        styles[priority] || styles.Medium
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[priority] || dots.Medium}`} />
      {priority}
    </span>
  );
}

export function StatusBadge({ status }) {
  const styles = {
    "To Do": "bg-zinc-100 text-zinc-700 border-zinc-200",
    "In Progress": "bg-sky-50 text-sky-700 border-sky-200",
    Completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };
  const icons = {
    "To Do": <Clock className="mr-1 h-3 w-3" />,
    "In Progress": <Loader2 className="mr-1 h-3 w-3" />,
    Completed: <CheckCircle2 className="mr-1 h-3 w-3" />,
  };
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${
        styles[status] || styles["To Do"]
      }`}
    >
      {icons[status] || null}
      {status}
    </span>
  );
}

export function ProjectStatusBadge({ status }) {
  const styles = {
    Active: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    Completed: "bg-zinc-100 text-zinc-700 border-zinc-200",
    "On Hold": "bg-amber-50 text-amber-800 border-amber-200/80",
  };
  const dots = {
    Active: "bg-emerald-500",
    Completed: "bg-zinc-500",
    "On Hold": "bg-amber-500",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
        styles[status] || styles.Active
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status] || dots.Active}`} />
      {status}
    </span>
  );
}

export function ErrorAlert({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs font-medium text-rose-600 hover:text-rose-800"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-[#F7F6F3] text-zinc-600">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-zinc-900">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-zinc-500">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingSkeleton({ rows = 3 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-20 animate-pulse rounded-xl border border-zinc-200/80 bg-white p-4"
        >
          <div className="flex items-center justify-between">
            <div className="h-3.5 w-1/3 rounded bg-zinc-200" />
            <div className="h-5 w-16 rounded bg-zinc-100" />
          </div>
          <div className="mt-3.5 h-3 w-2/3 rounded bg-zinc-100" />
        </div>
      ))}
    </div>
  );
}

export function formatDate(dateVal) {
  if (!dateVal) return "—";
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function isOverdueDate(dateVal, status) {
  if (!dateVal || status === "Completed") return false;
  const d = new Date(dateVal);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  return d < startOfToday;
}
