import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import Project from "@/models/Project";
import Task from "@/models/Task";
import Activity from "@/models/Activity";
import WorkspaceMember from "@/models/WorkspaceMember";
import Doc from "@/models/Doc";

export async function GET(request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const activityType = (searchParams.get("type") || "All").trim();

  await connectDB();

  const activityQuery = { workspaceId: auth.workspaceId };
  if (activityType && activityType !== "All") {
    activityQuery.type = activityType;
  }

  const [projects, tasks, members, activities, docsCount] = await Promise.all([
    Project.find({ workspaceId: auth.workspaceId }).lean(),
    Task.find({ workspaceId: auth.workspaceId })
      .populate("projectId", "name color")
      .populate("assigneeId", "name email avatarColor jobTitle")
      .lean(),
    WorkspaceMember.find({ workspaceId: auth.workspaceId }).lean(),
    Activity.find(activityQuery).sort({ createdAt: -1 }).limit(40).lean(),
    Doc.countDocuments({ workspaceId: auth.workspaceId }),
  ]);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const memberWorkloadMap = new Map();
  for (const m of members) {
    memberWorkloadMap.set(String(m._id), {
      _id: m._id,
      name: m.name,
      email: m.email,
      role: m.role,
      jobTitle: m.jobTitle,
      avatarColor: m.avatarColor,
      status: m.status,
      total: 0,
      completed: 0,
      inProgress: 0,
      todo: 0,
      overdue: 0,
    });
  }

  let completed = 0;
  let inProgress = 0;
  let todo = 0;
  let overdue = 0;

  for (const t of tasks) {
    if (t.status === "Completed") completed += 1;
    else if (t.status === "In Progress") inProgress += 1;
    else todo += 1;

    const isOverdue =
      t.status !== "Completed" &&
      t.dueDate &&
      new Date(t.dueDate) < startOfToday;
    if (isOverdue) overdue += 1;

    const aid = t.assigneeId ? String(t.assigneeId._id || t.assigneeId) : null;
    if (aid && memberWorkloadMap.has(aid)) {
      const mw = memberWorkloadMap.get(aid);
      mw.total += 1;
      if (t.status === "Completed") mw.completed += 1;
      else if (t.status === "In Progress") mw.inProgress += 1;
      else mw.todo += 1;
      if (isOverdue) mw.overdue += 1;
    }
  }

  const memberWorkload = Array.from(memberWorkloadMap.values()).map((mw) => ({
    ...mw,
    completionRate:
      mw.total > 0 ? Math.round((mw.completed / mw.total) * 100) : 0,
  }));

  const projectHealth = projects.map((p) => {
    const pTasks = tasks.filter(
      (t) => String(t.projectId?._id || t.projectId) === String(p._id)
    );
    const pDone = pTasks.filter((t) => t.status === "Completed").length;
    const pOverdue = pTasks.filter(
      (t) =>
        t.status !== "Completed" &&
        t.dueDate &&
        new Date(t.dueDate) < startOfToday
    ).length;
    const progress =
      pTasks.length > 0 ? Math.round((pDone / pTasks.length) * 100) : 0;

    return {
      _id: p._id,
      name: p.name,
      color: p.color,
      status: p.status,
      deadline: p.deadline,
      totalTasks: pTasks.length,
      completedTasks: pDone,
      overdueTasks: pOverdue,
      progress,
    };
  });

  return NextResponse.json({
    summary: {
      totalProjects: projects.length,
      totalTasks: tasks.length,
      completedTasks: completed,
      inProgressTasks: inProgress,
      todoTasks: todo,
      overdueTasks: overdue,
      docsCount,
      teamCount: members.length,
      completionRate:
        tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0,
    },
    memberWorkload,
    projectHealth,
    activities,
    tasksForExport: tasks.map((t) => ({
      title: t.title,
      project: t.projectId?.name || "",
      assignee: t.assigneeId?.name || "Unassigned",
      priority: t.priority,
      status: t.status,
      dueDate: t.dueDate ? new Date(t.dueDate).toISOString().slice(0, 10) : "",
    })),
  });
}
