import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { isValidObjectId } from "@/lib/serialize";
import Project from "@/models/Project";
import Task from "@/models/Task";
import WorkspaceMember from "@/models/WorkspaceMember";

const PROJECT_COLORS = ["#2563eb", "#7c3aed", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899"];

export async function GET(request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get("search") || "").trim();
  const status = (searchParams.get("status") || "").trim();

  await connectDB();

  const query = { workspaceId: auth.workspaceId };
  if (status && status !== "All") {
    query.status = status;
  }
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
    ];
  }

  const projects = await Project.find(query)
    .populate("memberIds", "name email avatarColor jobTitle role")
    .sort({ createdAt: -1 })
    .lean();

  const projectIds = projects.map((p) => p._id);
  const tasks = await Task.find({
    workspaceId: auth.workspaceId,
    projectId: { $in: projectIds },
  })
    .select("projectId status dueDate")
    .lean();

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const statsMap = new Map();
  for (const t of tasks) {
    const key = String(t.projectId);
    if (!statsMap.has(key)) {
      statsMap.set(key, {
        totalTasks: 0,
        completedTasks: 0,
        inProgressTasks: 0,
        todoTasks: 0,
        overdueTasks: 0,
      });
    }
    const s = statsMap.get(key);
    s.totalTasks += 1;
    if (t.status === "Completed") s.completedTasks += 1;
    else if (t.status === "In Progress") s.inProgressTasks += 1;
    else s.todoTasks += 1;

    if (
      t.status !== "Completed" &&
      t.dueDate &&
      new Date(t.dueDate) < startOfToday
    ) {
      s.overdueTasks += 1;
    }
  }

  const enriched = projects.map((p) => {
    const s = statsMap.get(String(p._id)) || {
      totalTasks: 0,
      completedTasks: 0,
      inProgressTasks: 0,
      todoTasks: 0,
      overdueTasks: 0,
    };
    const progress =
      s.totalTasks > 0
        ? Math.round((s.completedTasks / s.totalTasks) * 100)
        : 0;
    return {
      ...p,
      ...s,
      progress,
    };
  });

  return NextResponse.json({ projects: enriched });
}

export async function POST(request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const description = String(body.description || "").trim();
    const status = ["Active", "Completed", "On Hold"].includes(body.status)
      ? body.status
      : "Active";
    const deadline = body.deadline ? new Date(body.deadline) : null;
    const color =
      typeof body.color === "string" && /^#[0-9a-fA-F]{6}$/.test(body.color)
        ? body.color
        : PROJECT_COLORS[Math.floor(Math.random() * PROJECT_COLORS.length)];

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Project name must be at least 2 characters." },
        { status: 400 }
      );
    }

    if (deadline && Number.isNaN(deadline.getTime())) {
      return NextResponse.json(
        { error: "Invalid deadline date." },
        { status: 400 }
      );
    }

    await connectDB();

    let validMemberIds = [];
    if (Array.isArray(body.memberIds) && body.memberIds.length > 0) {
      const candidateIds = body.memberIds.filter(isValidObjectId);
      const workspaceMembers = await WorkspaceMember.find({
        _id: { $in: candidateIds },
        workspaceId: auth.workspaceId,
      })
        .select("_id")
        .lean();
      validMemberIds = workspaceMembers.map((m) => m._id);
    } else if (auth.membership?._id) {
      validMemberIds = [auth.membership._id];
    }

    const project = await Project.create({
      workspaceId: auth.workspaceId,
      name,
      description,
      deadline,
      status,
      color,
      memberIds: validMemberIds,
      createdBy: auth.user._id,
    });

    await logActivity({
      workspaceId: auth.workspaceId,
      projectId: project._id,
      actorId: auth.user._id,
      actorName: auth.user.name,
      type: "project_created",
      message: `${auth.user.name} created project "${project.name}"`,
    });

    const populated = await Project.findById(project._id)
      .populate("memberIds", "name email avatarColor jobTitle role")
      .lean();

    return NextResponse.json(
      {
        project: {
          ...populated,
          totalTasks: 0,
          completedTasks: 0,
          inProgressTasks: 0,
          todoTasks: 0,
          overdueTasks: 0,
          progress: 0,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create project error:", error);
    return NextResponse.json(
      { error: "Failed to create project." },
      { status: 500 }
    );
  }
}
