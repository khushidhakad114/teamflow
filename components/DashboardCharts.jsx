"use client";

import { useState } from "react";
import Link from "next/link";

export function ProjectProgressChart({ projects = [] }) {
  const [hoveredId, setHoveredId] = useState(null);

  if (projects.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-zinc-200 bg-[#FBFBFA] text-xs text-zinc-400">
        Create a project and add tasks to see progress here.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {projects.slice(0, 6).map((p) => {
        const total = p.totalTasks || 0;
        const compPct = total ? (p.completedTasks / total) * 100 : 0;
        const progPct = total ? (p.inProgressTasks / total) * 100 : 0;
        const todoPct = total ? (p.todoTasks / total) * 100 : 0;
        const isHovered = hoveredId === p._id;

        return (
          <div
            key={p._id}
            onMouseEnter={() => setHoveredId(p._id)}
            onMouseLeave={() => setHoveredId(null)}
            className="rounded-lg border border-transparent p-2.5 transition hover:border-zinc-200/80 hover:bg-[#F7F6F3]"
          >
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <Link
                href={`/projects/${p._id}`}
                className="flex min-w-0 items-center gap-2 font-medium text-zinc-800 hover:text-zinc-950"
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: p.color || "#18181b" }}
                />
                <span className="truncate">{p.name}</span>
              </Link>
              <div className="flex shrink-0 items-center gap-2.5 text-xs text-zinc-500">
                <span className="font-mono text-[11px]">
                  {p.completedTasks}/{total}
                </span>
                <span className="font-mono text-xs font-semibold text-zinc-900">
                  {p.progress}%
                </span>
              </div>
            </div>

            <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
              {total > 0 && (
                <>
                  <div
                    className="h-full bg-emerald-600 transition-all duration-300"
                    style={{ width: `${compPct}%` }}
                  />
                  <div
                    className="h-full bg-sky-500 transition-all duration-300"
                    style={{ width: `${progPct}%` }}
                  />
                  <div
                    className="h-full bg-zinc-300 transition-all duration-300"
                    style={{ width: `${todoPct}%` }}
                  />
                </>
              )}
            </div>

            {isHovered && (
              <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-zinc-500">
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                  Completed: {p.completedTasks}
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                  In Progress: {p.inProgressTasks}
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-zinc-300" />
                  To Do: {p.todoTasks}
                </span>
                {p.overdueTasks > 0 && (
                  <span className="font-medium text-rose-600">
                    Overdue: {p.overdueTasks}
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function TaskStatusDonut({ stats }) {
  const [activeSegment, setActiveSegment] = useState(null);

  const completed = stats?.completedTasks || 0;
  const inProgress = stats?.inProgressTasks || 0;
  const todo = stats?.todoTasks || 0;
  const total = completed + inProgress + todo;

  const segments = [
    { key: "Completed", value: completed, color: "#059669" },
    { key: "In Progress", value: inProgress, color: "#0284c7" },
    { key: "To Do", value: todo, color: "#a1a1aa" },
  ];

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  let offsetAccumulator = 0;

  const activeData = segments.find((s) => s.key === activeSegment);

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-around">
      <div className="relative flex h-36 w-36 items-center justify-center">
        <svg className="h-36 w-36 -rotate-90" viewBox="0 0 132 132">
          <circle
            cx="66"
            cy="66"
            r={radius}
            fill="transparent"
            stroke="#f4f4f5"
            strokeWidth="14"
          />
          {total > 0 &&
            segments.map((seg) => {
              const fraction = seg.value / total;
              const dash = fraction * circumference;
              const gap = circumference - dash;
              const currentOffset = offsetAccumulator;
              offsetAccumulator += dash;
              if (seg.value === 0) return null;
              return (
                <circle
                  key={seg.key}
                  cx="66"
                  cy="66"
                  r={radius}
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth={activeSegment === seg.key ? "18" : "14"}
                  strokeDasharray={`${dash} ${gap}`}
                  strokeDashoffset={-currentOffset}
                  className="cursor-pointer transition-all duration-200"
                  onMouseEnter={() => setActiveSegment(seg.key)}
                  onMouseLeave={() => setActiveSegment(null)}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-2xl font-semibold text-zinc-900">
            {activeData ? activeData.value : total}
          </span>
          <span className="text-[11px] font-medium text-zinc-500">
            {activeData ? activeData.key : "Total"}
          </span>
        </div>
      </div>

      <div className="w-full max-w-[200px] space-y-1.5">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div
              key={seg.key}
              onMouseEnter={() => setActiveSegment(seg.key)}
              onMouseLeave={() => setActiveSegment(null)}
              className={`flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                activeSegment === seg.key ? "bg-[#F7F6F3]" : "hover:bg-[#F7F6F3]"
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="font-medium text-zinc-700">{seg.key}</span>
              </div>
              <span className="font-mono font-semibold text-zinc-900">
                {seg.value}{" "}
                <span className="font-normal text-zinc-400">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PriorityBreakdownBar({ breakdown = { High: 0, Medium: 0, Low: 0 } }) {
  const high = breakdown.High || 0;
  const medium = breakdown.Medium || 0;
  const low = breakdown.Low || 0;
  const total = high + medium + low;

  const items = [
    { label: "High", count: high, bar: "bg-rose-500" },
    { label: "Medium", count: medium, bar: "bg-amber-500" },
    { label: "Low", count: low, bar: "bg-zinc-400" },
  ];

  return (
    <div className="space-y-3">
      <div className="flex h-2 w-full overflow-hidden rounded-full bg-zinc-100">
        {total > 0 && (
          <>
            <div className="h-full bg-rose-500 transition-all" style={{ width: `${(high / total) * 100}%` }} />
            <div className="h-full bg-amber-500 transition-all" style={{ width: `${(medium / total) * 100}%` }} />
            <div className="h-full bg-zinc-400 transition-all" style={{ width: `${(low / total) * 100}%` }} />
          </>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {items.map((item) => (
          <div
            key={item.label}
            className="rounded-lg border border-zinc-200/70 bg-[#FBFBFA] px-3 py-2"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-500">
              <span className={`h-1.5 w-1.5 rounded-full ${item.bar}`} />
              <span>{item.label}</span>
            </div>
            <p className="mt-1 font-mono text-base font-semibold text-zinc-900">
              {item.count}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
