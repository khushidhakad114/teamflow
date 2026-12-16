import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { isValidObjectId } from "@/lib/serialize";
import Task from "@/models/Task";
import Project from "@/models/Project";
import WorkspaceMember from "@/models/WorkspaceMember";

export async function PATCH(request, { params }) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid task ID." }, { status: 400 });
  }

  try {
    const body = await request.json();
    await connectDB();

    const task = await Task.findOne({
      _id: id,
      workspaceId: auth.workspaceId,
    });

    if (!task) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }

    const prevStatus = task.status;
    const prevAssigneeId = task.assigneeId ? String(task.assigneeId) : null;
    const prevDueDate = task.dueDate
      ? task.dueDate.toISOString().slice(0, 10)
      : null;

    if (typeof body.title === "string") {
      const trimmed = body.title.trim();
      if (trimmed.length < 2) {
        return NextResponse.json(
          { error: "Task title must be at least 2 characters." },
          { status: 400 }
        );
      }
      task.title = trimmed;
    }

    if (typeof body.description === "string") {
      task.description = body.description.trim();
    }

    if (["Low", "Medium", "High"].includes(body.priority)) {
      task.priority = body.priority;
    }

    if (["To Do", "In Progress", "Completed"].includes(body.status)) {
      task.status = body.status;
    }

    if (typeof body.order === "number") {
      task.order = body.order;
    }

    if (body.projectId && isValidObjectId(body.projectId)) {
      const proj = await Project.findOne({
        _id: body.projectId,
        workspaceId: auth.workspaceId,
      }).lean();
      if (proj) {
        task.projectId = proj._id;
      }
    }

    let assignedMember = null;
    if (body.assigneeId !== undefined) {
      if (!body.assigneeId) {
        task.assigneeId = null;
      } else if (isValidObjectId(body.assigneeId)) {
        assignedMember = await WorkspaceMember.findOne({
          _id: body.assigneeId,
          workspaceId: auth.workspaceId,
        }).lean();
        if (!assignedMember) {
          return NextResponse.json(
            { error: "Assignee does not belong to this workspace." },
            { status: 400 }
          );
        }
        task.assigneeId = assignedMember._id;
      }
    }

    if (body.dueDate !== undefined) {
      if (!body.dueDate) {
        task.dueDate = null;
      } else {
        const parsed = new Date(body.dueDate);
        if (Number.isNaN(parsed.getTime())) {
          return NextResponse.json(
            { error: "Invalid due date." },
            { status: 400 }
          );
        }
        task.dueDate = parsed;
      }
    }

    if (Array.isArray(body.subtasks)) {
      task.subtasks = body.subtasks
        .filter((s) => s && String(s.title || "").trim().length > 0)
        .map((s) => ({
          ...(s._id && isValidObjectId(s._id) ? { _id: s._id } : {}),
          title: String(s.title).trim(),
          completed: Boolean(s.completed),
        }));
    }

    if (typeof body.addComment === "string" && body.addComment.trim().length > 0) {
      task.comments.push({
        authorId: auth.user._id,
        authorName: auth.user.name,
        authorColor: auth.user.avatarColor || "#18181b",
        text: body.addComment.trim(),
        createdAt: new Date(),
      });
    }

    if (body.deleteCommentId && isValidObjectId(body.deleteCommentId)) {
      task.comments = task.comments.filter(
        (c) => String(c._id) !== String(body.deleteCommentId)
      );
    }

    await task.save();

    const newAssigneeId = task.assigneeId ? String(task.assigneeId) : null;
    const newDueDate = task.dueDate
      ? task.dueDate.toISOString().slice(0, 10)
      : null;

    if (prevStatus !== "Completed" && task.status === "Completed") {
      await logActivity({
        workspaceId: auth.workspaceId,
        projectId: task.projectId,
        taskId: task._id,
        actorId: auth.user._id,
        actorName: auth.user.name,
        type: "task_completed",
        message: `${auth.user.name} completed task "${task.title}"`,
      });
    } else if (
      body.assigneeId !== undefined &&
      newAssigneeId &&
      newAssigneeId !== prevAssigneeId &&
      assignedMember
    ) {
      await logActivity({
        workspaceId: auth.workspaceId,
        projectId: task.projectId,
        taskId: task._id,
        actorId: auth.user._id,
        actorName: auth.user.name,
        type: "task_assigned",
        message: `${auth.user.name} assigned "${task.title}" to ${assignedMember.name}`,
      });
    } else if (body.dueDate !== undefined && newDueDate !== prevDueDate) {
      await logActivity({
        workspaceId: auth.workspaceId,
        projectId: task.projectId,
        taskId: task._id,
        actorId: auth.user._id,
        actorName: auth.user.name,
        type: "deadline_updated",
        message: `${auth.user.name} updated due date for "${task.title}"`,
      });
    } else if (prevStatus !== task.status) {
      await logActivity({
        workspaceId: auth.workspaceId,
        projectId: task.projectId,
        taskId: task._id,
        actorId: auth.user._id,
        actorName: auth.user.name,
        type: "task_updated",
        message: `${auth.user.name} moved "${task.title}" to ${task.status}`,
      });
    }

    const populated = await Task.findById(task._id)
      .populate("projectId", "name color")
      .populate("assigneeId", "name email avatarColor jobTitle")
      .lean();

    return NextResponse.json({ task: populated });
  } catch (error) {
    console.error("Update task error:", error);
    return NextResponse.json(
      { error: "Failed to update task." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, { params }) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid task ID." }, { status: 400 });
  }

  await connectDB();

  const deleted = await Task.findOneAndDelete({
    _id: id,
    workspaceId: auth.workspaceId,
  });

  if (!deleted) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
