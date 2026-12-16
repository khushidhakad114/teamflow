import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { isValidObjectId } from "@/lib/serialize";
import Project from "@/models/Project";
import Task from "@/models/Task";
import Activity from "@/models/Activity";
import WorkspaceMember from "@/models/WorkspaceMember";

export async function GET(_request, { params }) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid project ID." }, { status: 400 });
  }

  await connectDB();

  const project = await Project.findOne({
    _id: id,
    workspaceId: auth.workspaceId,
  })
    .populate("memberIds", "name email avatarColor jobTitle role")
    .lean();

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const tasks = await Task.find({
    projectId: project._id,
    workspaceId: auth.workspaceId,
  })
    .populate("assigneeId", "name email avatarColor jobTitle")
    .sort({ createdAt: -1 })
    .lean();

  const activities = await Activity.find({
    projectId: project._id,
    workspaceId: auth.workspaceId,
  })
    .sort({ createdAt: -1 })
    .limit(15)
    .lean();

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === "Completed").length;
  const progress =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return NextResponse.json({
    project: {
      ...project,
      totalTasks,
      completedTasks,
      progress,
    },
    tasks,
    activities,
  });
}

export async function PATCH(request, { params }) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid project ID." }, { status: 400 });
  }

  try {
    const body = await request.json();
    await connectDB();

    const project = await Project.findOne({
      _id: id,
      workspaceId: auth.workspaceId,
    });

    if (!project) {
      return NextResponse.json(
        { error: "Project not found." },
        { status: 404 }
      );
    }

    const oldDeadline = project.deadline
      ? project.deadline.toISOString().slice(0, 10)
      : null;

    if (typeof body.name === "string") {
      const trimmed = body.name.trim();
      if (trimmed.length < 2) {
        return NextResponse.json(
          { error: "Project name must be at least 2 characters." },
          { status: 400 }
        );
      }
      project.name = trimmed;
    }

    if (typeof body.description === "string") {
      project.description = body.description.trim();
    }

    if (["Active", "Completed", "On Hold"].includes(body.status)) {
      project.status = body.status;
    }

    if (
      typeof body.color === "string" &&
      /^#[0-9a-fA-F]{6}$/.test(body.color)
    ) {
      project.color = body.color;
    }

    if (body.deadline !== undefined) {
      if (!body.deadline) {
        project.deadline = null;
      } else {
        const parsed = new Date(body.deadline);
        if (Number.isNaN(parsed.getTime())) {
          return NextResponse.json(
            { error: "Invalid deadline date." },
            { status: 400 }
          );
        }
        project.deadline = parsed;
      }
    }

    if (Array.isArray(body.memberIds)) {
      const candidateIds = body.memberIds.filter(isValidObjectId);
      const workspaceMembers = await WorkspaceMember.find({
        _id: { $in: candidateIds },
        workspaceId: auth.workspaceId,
      })
        .select("_id")
        .lean();
      project.memberIds = workspaceMembers.map((m) => m._id);
    }

    await project.save();

    const newDeadline = project.deadline
      ? project.deadline.toISOString().slice(0, 10)
      : null;

    if (body.deadline !== undefined && oldDeadline !== newDeadline) {
      await logActivity({
        workspaceId: auth.workspaceId,
        projectId: project._id,
        actorId: auth.user._id,
        actorName: auth.user.name,
        type: "deadline_updated",
        message: `${auth.user.name} updated deadline for "${project.name}"`,
      });
    } else {
      await logActivity({
        workspaceId: auth.workspaceId,
        projectId: project._id,
        actorId: auth.user._id,
        actorName: auth.user.name,
        type: "project_updated",
        message: `${auth.user.name} updated project "${project.name}"`,
      });
    }

    const populated = await Project.findById(project._id)
      .populate("memberIds", "name email avatarColor jobTitle role")
      .lean();

    return NextResponse.json({ project: populated });
  } catch (error) {
    console.error("Update project error:", error);
    return NextResponse.json(
      { error: "Failed to update project." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, { params }) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid project ID." }, { status: 400 });
  }

  await connectDB();

  const project = await Project.findOne({
    _id: id,
    workspaceId: auth.workspaceId,
  });

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  await Task.deleteMany({
    projectId: project._id,
    workspaceId: auth.workspaceId,
  });

  await Project.deleteOne({ _id: project._id });

  await logActivity({
    workspaceId: auth.workspaceId,
    actorId: auth.user._id,
    actorName: auth.user.name,
    type: "project_deleted",
    message: `${auth.user.name} deleted project "${project.name}"`,
  });

  return NextResponse.json({ success: true });
}
