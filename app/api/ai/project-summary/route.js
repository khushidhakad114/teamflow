import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { callAiJson, isAiConfigured } from "@/lib/ai";
import { isValidObjectId } from "@/lib/serialize";
import Project from "@/models/Project";
import Task from "@/models/Task";

export async function POST(request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const { projectId } = body;

    if (!isValidObjectId(projectId)) {
      return NextResponse.json(
        { error: "Please select a valid project." },
        { status: 400 }
      );
    }

    await connectDB();

    const project = await Project.findOne({
      _id: projectId,
      workspaceId: auth.workspaceId,
    }).lean();

    if (!project) {
      return NextResponse.json(
        { error: "Project not found." },
        { status: 404 }
      );
    }

    const tasks = await Task.find({
      projectId: project._id,
      workspaceId: auth.workspaceId,
    })
      .populate("assigneeId", "name")
      .lean();

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const completed = tasks.filter((t) => t.status === "Completed");
    const inProgress = tasks.filter((t) => t.status === "In Progress");
    const todo = tasks.filter((t) => t.status === "To Do");
    const overdue = tasks.filter(
      (t) =>
        t.status !== "Completed" &&
        t.dueDate &&
        new Date(t.dueDate) < startOfToday
    );

    const metrics = {
      projectName: project.name,
      totalTasks: tasks.length,
      completedCount: completed.length,
      inProgressCount: inProgress.length,
      todoCount: todo.length,
      overdueCount: overdue.length,
      progress:
        tasks.length > 0
          ? Math.round((completed.length / tasks.length) * 100)
          : 0,
    };

    if (!isAiConfigured()) {
      return NextResponse.json(
        {
          code: "MISSING_API_KEY",
          error:
            "AI assistant is not configured yet. Add your AI API key in .env.local to run project summaries.",
          metrics,
        },
        { status: 503 }
      );
    }

    const taskLines = tasks.map((t) => {
      const due = t.dueDate
        ? new Date(t.dueDate).toISOString().slice(0, 10)
        : "No due date";
      const isOverdue =
        t.status !== "Completed" &&
        t.dueDate &&
        new Date(t.dueDate) < startOfToday;
      return `- [${t.status}] (${t.priority} priority) "${t.title}" | Assignee: ${
        t.assigneeId?.name || "Unassigned"
      } | Due: ${due}${isOverdue ? " [OVERDUE]" : ""}`;
    });

    const schema = {
      type: "OBJECT",
      properties: {
        executiveSummary: { type: "STRING" },
        completedSummary: { type: "STRING" },
        pendingSummary: { type: "STRING" },
        overdueAlerts: {
          type: "ARRAY",
          items: { type: "STRING" },
        },
        nextActions: {
          type: "ARRAY",
          items: { type: "STRING" },
        },
      },
      required: [
        "executiveSummary",
        "completedSummary",
        "pendingSummary",
        "overdueAlerts",
        "nextActions",
      ],
    };

    const analysis = await callAiJson({
      systemInstruction:
        "You are a thoughtful engineering and product lead giving a clear, human standup update to your team. Base everything strictly on the provided task list. Keep the tone natural, direct, and actionable—no robotic buzzwords. Summarize what has shipped, what is still in motion, any overdue items needing attention, and 3-5 practical next steps.",
      prompt: `Project: ${project.name}
Status: ${project.status}
Deadline: ${
        project.deadline
          ? new Date(project.deadline).toISOString().slice(0, 10)
          : "Not set"
      }
Description: ${project.description || "None"}

Metrics: ${completed.length} completed, ${inProgress.length} in progress, ${todo.length} to do, ${overdue.length} overdue (${tasks.length} total).

Tasks:
${taskLines.length > 0 ? taskLines.join("\n") : "No tasks created yet."}`,
      schema,
    });

    return NextResponse.json({
      analysis,
      metrics,
    });
  } catch (error) {
    console.error("AI project summary error:", error);
    return NextResponse.json(
      {
        code: error.code || "AI_ERROR",
        error: error.message || "Failed to generate project summary.",
      },
      { status: error.code === "MISSING_API_KEY" ? 503 : 500 }
    );
  }
}
