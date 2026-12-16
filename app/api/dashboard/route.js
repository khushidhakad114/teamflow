import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import Project from "@/models/Project";
import Task from "@/models/Task";
import Activity from "@/models/Activity";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  await connectDB();

  const [projects, tasks, recentActivities] = await Promise.all([
    Project.find({ workspaceId: auth.workspaceId })
      .sort({ createdAt: -1 })
      .lean(),
    Task.find({ workspaceId: auth.workspaceId })
      .populate("projectId", "name color")
      .populate("assigneeId", "name avatarColor")
      .lean(),
    Activity.find({ workspaceId: auth.workspaceId })
      .sort({ createdAt: -1 })
      .limit(15)
      .lean(),
  ]);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  let completedTasks = 0;
  let inProgressTasks = 0;
  let todoTasks = 0;
  let overdueTasks = 0;
  const priorityBreakdown = { High: 0, Medium: 0, Low: 0 };

  const projectTaskMap = new Map();

  for (const task of tasks) {
    if (task.status === "Completed") completedTasks += 1;
    else if (task.status === "In Progress") inProgressTasks += 1;
    else todoTasks += 1;

    if (priorityBreakdown[task.priority] !== undefined) {
      priorityBreakdown[task.priority] += 1;
    }

    const isOverdue =
      task.status !== "Completed" &&
      task.dueDate &&
      new Date(task.dueDate) < startOfToday;

    if (isOverdue) overdueTasks += 1;

    const pid = String(task.projectId?._id || task.projectId);
    if (!projectTaskMap.has(pid)) {
      projectTaskMap.set(pid, {
        total: 0,
        completed: 0,
        inProgress: 0,
        todo: 0,
        overdue: 0,
      });
    }
    const ps = projectTaskMap.get(pid);
    ps.total += 1;
    if (task.status === "Completed") ps.completed += 1;
    else if (task.status === "In Progress") ps.inProgress += 1;
    else ps.todo += 1;
    if (isOverdue) ps.overdue += 1;
  }

  const projectProgress = projects.map((p) => {
    const ps = projectTaskMap.get(String(p._id)) || {
      total: 0,
      completed: 0,
      inProgress: 0,
      todo: 0,
      overdue: 0,
    };
    const progress =
      ps.total > 0 ? Math.round((ps.completed / ps.total) * 100) : 0;
    return {
      _id: p._id,
      name: p.name,
      color: p.color,
      status: p.status,
      deadline: p.deadline,
      totalTasks: ps.total,
      completedTasks: ps.completed,
      inProgressTasks: ps.inProgress,
      todoTasks: ps.todo,
      overdueTasks: ps.overdue,
      progress,
    };
  });

  const upcomingTasks = tasks
    .filter((t) => t.status !== "Completed" && t.dueDate)
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 6);

  return NextResponse.json({
    stats: {
      totalProjects: projects.length,
      totalTasks: tasks.length,
      completedTasks,
      pendingTasks: todoTasks + inProgressTasks,
      todoTasks,
      inProgressTasks,
      overdueTasks,
    },
    projectProgress,
    priorityBreakdown,
    recentActivities,
    upcomingTasks,
  });
}
