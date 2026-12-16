import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { isValidObjectId } from "@/lib/serialize";
import Task from "@/models/Task";
import Project from "@/models/Project";
import WorkspaceMember from "@/models/WorkspaceMember";

export async function GET(request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId");
  const status = searchParams.get("status");
  const priority = searchParams.get("priority");
  const assigneeId = searchParams.get("assigneeId");
  const mine = searchParams.get("mine") === "true";
  const search = (searchParams.get("search") || "").trim();

  await connectDB();

  const query = { workspaceId: auth.workspaceId };

  if (projectId && projectId !== "All" && isValidObjectId(projectId)) {
    query.projectId = projectId;
  }
  if (status && status !== "All") {
    query.status = status;
  }
  if (priority && priority !== "All") {
    query.priority = priority;
  }
  if (mine && auth.membership?._id) {
    query.assigneeId = auth.membership._id;
  } else if (assigneeId && assigneeId !== "All" && isValidObjectId(assigneeId)) {
    query.assigneeId = assigneeId;
  }
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
    ];
  }

  const tasks = await Task.find(query)
    .populate("projectId", "name color")
    .populate("assigneeId", "name email avatarColor jobTitle")
    .sort({ order: 1, createdAt: -1 })
    .lean();

  return NextResponse.json({ tasks });
}

export async function POST(request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    await connectDB();

    // Support bulk creation (used by AI Task Generator) and single task creation
    const items = Array.isArray(body.tasks) ? body.tasks : [body];
    if (items.length === 0) {
      return NextResponse.json(
        { error: "At least one task is required." },
        { status: 400 }
      );
    }

    const createdTasks = [];

    for (const item of items) {
      const title = String(item.title || "").trim();
      const projectId = item.projectId || body.projectId;

      if (title.length < 2) {
        return NextResponse.json(
          { error: "Task title must be at least 2 characters." },
          { status: 400 }
        );
      }

      if (!isValidObjectId(projectId)) {
        return NextResponse.json(
          { error: "Please select a valid project." },
          { status: 400 }
        );
      }

      const project = await Project.findOne({
        _id: projectId,
        workspaceId: auth.workspaceId,
      }).lean();

      if (!project) {
        return NextResponse.json(
          { error: "Selected project was not found in your workspace." },
          { status: 404 }
        );
      }

      let validAssignee = null;
      if (item.assigneeId && isValidObjectId(item.assigneeId)) {
        validAssignee = await WorkspaceMember.findOne({
          _id: item.assigneeId,
          workspaceId: auth.workspaceId,
        }).lean();
      }

      const priority = ["Low", "Medium", "High"].includes(item.priority)
        ? item.priority
        : "Medium";
      const status = ["To Do", "In Progress", "Completed"].includes(item.status)
        ? item.status
        : "To Do";

      let dueDate = null;
      if (item.dueDate) {
        const parsed = new Date(item.dueDate);
        if (!Number.isNaN(parsed.getTime())) {
          dueDate = parsed;
        }
      }

      const task = await Task.create({
        workspaceId: auth.workspaceId,
        projectId: project._id,
        title,
        description: String(item.description || "").trim(),
        assigneeId: validAssignee ? validAssignee._id : null,
        priority,
        status,
        dueDate,
        createdBy: auth.user._id,
      });

      await logActivity({
        workspaceId: auth.workspaceId,
        projectId: project._id,
        taskId: task._id,
        actorId: auth.user._id,
        actorName: auth.user.name,
        type: "task_added",
        message: `${auth.user.name} added task "${task.title}" to ${project.name}`,
      });

      if (validAssignee) {
        await logActivity({
          workspaceId: auth.workspaceId,
          projectId: project._id,
          taskId: task._id,
          actorId: auth.user._id,
          actorName: auth.user.name,
          type: "task_assigned",
          message: `${auth.user.name} assigned "${task.title}" to ${validAssignee.name}`,
        });
      }

      const populated = await Task.findById(task._id)
        .populate("projectId", "name color")
        .populate("assigneeId", "name email avatarColor jobTitle")
        .lean();

      createdTasks.push(populated);
    }

    return NextResponse.json(
      Array.isArray(body.tasks)
        ? { tasks: createdTasks }
        : { task: createdTasks[0] },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create task error:", error);
    return NextResponse.json(
      { error: "Failed to create task." },
      { status: 500 }
    );
  }
}
