import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import Project from "@/models/Project";
import Task from "@/models/Task";
import Doc from "@/models/Doc";
import WorkspaceMember from "@/models/WorkspaceMember";

function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

export async function POST() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    await connectDB();

    const existingTasks = await Task.countDocuments({
      workspaceId: auth.workspaceId,
    });

    if (existingTasks >= 3) {
      return NextResponse.json(
        { error: "Workspace already has projects and tasks." },
        { status: 400 }
      );
    }

    const sampleTeammates = [
      {
        name: "Riya Sharma",
        email: "riya.sharma@teamflow.demo",
        jobTitle: "Product Designer",
        avatarColor: "#e11d48",
        role: "admin",
      },
      {
        name: "Arjun Verma",
        email: "arjun.verma@teamflow.demo",
        jobTitle: "Backend Engineer",
        avatarColor: "#059669",
        role: "member",
      },
    ];

    for (const mate of sampleTeammates) {
      const exists = await WorkspaceMember.findOne({
        workspaceId: auth.workspaceId,
        email: mate.email,
      });
      if (!exists) {
        await WorkspaceMember.create({
          workspaceId: auth.workspaceId,
          userId: null,
          name: mate.name,
          email: mate.email,
          role: mate.role,
          jobTitle: mate.jobTitle,
          avatarColor: mate.avatarColor,
          status: "active",
        });
      }
    }

    const members = await WorkspaceMember.find({
      workspaceId: auth.workspaceId,
    }).lean();

    const ownerMember =
      members.find((m) => String(m.userId) === String(auth.user._id)) ||
      members[0];
    const designer =
      members.find((m) => m.email === "riya.sharma@teamflow.demo") ||
      ownerMember;
    const engineer =
      members.find((m) => m.email === "arjun.verma@teamflow.demo") ||
      ownerMember;

    const memberIds = members.map((m) => m._id);

    const projectDefs = [
      {
        name: "Customer Onboarding Portal",
        description:
          "Self-serve onboarding checklist, team invite flow, and analytics instrumentation for new signups.",
        status: "Active",
        color: "#18181b",
        deadline: daysFromNow(14),
        tasks: [
          {
            title: "Design interactive onboarding checklist UI",
            description: "Create step-by-step progress cards and empty states.",
            priority: "High",
            status: "Completed",
            assigneeId: designer?._id,
            dueDate: daysFromNow(-2),
            subtasks: [
              { title: "Sketch checklist wireframe", completed: true },
              { title: "Review copy with product team", completed: true },
            ],
            comments: [
              {
                authorName: designer?.name || auth.user.name,
                authorColor: designer?.avatarColor || "#e11d48",
                text: "Final spacing and typography tokens approved.",
              },
            ],
          },
          {
            title: "Build workspace invite email flow",
            description: "Allow workspace admins to invite teammates cleanly.",
            priority: "High",
            status: "In Progress",
            assigneeId: ownerMember?._id,
            dueDate: daysFromNow(2),
            subtasks: [
              { title: "Validate invitee email format", completed: true },
              { title: "Auto-link pending invites on signup", completed: false },
            ],
          },
          {
            title: "Instrument activation funnel metrics",
            description: "Track project creation and first task completion events.",
            priority: "Medium",
            status: "To Do",
            assigneeId: engineer?._id,
            dueDate: daysFromNow(6),
            subtasks: [
              { title: "Define activation milestones", completed: false },
              { title: "Verify event payloads in staging", completed: false },
            ],
          },
          {
            title: "QA mobile responsive layout",
            description: "Verify drawer navigation and card wrapping on 375px screens.",
            priority: "Low",
            status: "Completed",
            assigneeId: designer?._id,
            dueDate: daysFromNow(-1),
          },
        ],
      },
      {
        name: "Q2 API Performance Upgrade",
        description:
          "Database indexing, query caching, and latency reduction across core workspace endpoints.",
        status: "Active",
        color: "#0284c7",
        deadline: daysFromNow(21),
        tasks: [
          {
            title: "Add compound MongoDB indexes for tasks",
            description: "Optimize workspaceId + status + dueDate queries.",
            priority: "High",
            status: "Completed",
            assigneeId: engineer?._id,
            dueDate: daysFromNow(-3),
          },
          {
            title: "Benchmark dashboard aggregation latency",
            description: "Target sub-50ms p95 response for workspace metrics.",
            priority: "High",
            status: "In Progress",
            assigneeId: engineer?._id,
            dueDate: daysFromNow(-1),
          },
          {
            title: "Document rate limits & auth headers",
            description: "Publish internal API reference for frontend team.",
            priority: "Medium",
            status: "To Do",
            assigneeId: ownerMember?._id,
            dueDate: daysFromNow(9),
          },
        ],
      },
      {
        name: "Design System Refresh",
        description:
          "Unified typography, color tokens, badges, and accessible form components across the suite.",
        status: "Completed",
        color: "#059669",
        deadline: daysFromNow(-4),
        tasks: [
          {
            title: "Standardize priority & status pill tokens",
            description: "Ensure accessible contrast across light surfaces.",
            priority: "Medium",
            status: "Completed",
            assigneeId: designer?._id,
            dueDate: daysFromNow(-6),
          },
          {
            title: "Ship upgraded task board interactions",
            description: "Refine hover states and quick-move controls.",
            priority: "Low",
            status: "Completed",
            assigneeId: ownerMember?._id,
            dueDate: daysFromNow(-5),
          },
        ],
      },
    ];

    let createdProjectsCount = 0;
    let createdTasksCount = 0;
    let firstProjectId = null;

    for (const pDef of projectDefs) {
      const project = await Project.create({
        workspaceId: auth.workspaceId,
        name: pDef.name,
        description: pDef.description,
        status: pDef.status,
        color: pDef.color,
        deadline: pDef.deadline,
        memberIds,
        createdBy: auth.user._id,
      });
      if (!firstProjectId) firstProjectId = project._id;
      createdProjectsCount += 1;

      await logActivity({
        workspaceId: auth.workspaceId,
        projectId: project._id,
        actorId: auth.user._id,
        actorName: auth.user.name,
        type: "project_created",
        message: `${auth.user.name} created project "${project.name}"`,
      });

      for (const tDef of pDef.tasks) {
        const task = await Task.create({
          workspaceId: auth.workspaceId,
          projectId: project._id,
          title: tDef.title,
          description: tDef.description,
          priority: tDef.priority,
          status: tDef.status,
          assigneeId: tDef.assigneeId || null,
          dueDate: tDef.dueDate,
          subtasks: tDef.subtasks || [],
          comments: tDef.comments || [],
          createdBy: auth.user._id,
        });
        createdTasksCount += 1;

        await logActivity({
          workspaceId: auth.workspaceId,
          projectId: project._id,
          taskId: task._id,
          actorId: auth.user._id,
          actorName: auth.user.name,
          type: tDef.status === "Completed" ? "task_completed" : "task_added",
          message:
            tDef.status === "Completed"
              ? `${auth.user.name} completed task "${task.title}"`
              : `${auth.user.name} added task "${task.title}" to ${project.name}`,
        });
      }
    }

    const existingDocs = await Doc.countDocuments({
      workspaceId: auth.workspaceId,
    });
    if (existingDocs === 0) {
      await Doc.insertMany([
        {
          workspaceId: auth.workspaceId,
          projectId: firstProjectId,
          title: "Q2 Customer Onboarding Spec",
          category: "Spec",
          pinned: true,
          authorId: auth.user._id,
          authorName: auth.user.name,
          content:
            "## Goal\nHelp new teams reach their first active project and task board workflow within 3 minutes of signup.\n\n## Key Deliverables\n- Interactive 3-step setup checklist\n- Seamless teammate invitation linking\n- Weekly activation digest for workspace owners\n\n## Success Metric\nTarget 65%+ Day-1 workspace activation.",
        },
        {
          workspaceId: auth.workspaceId,
          projectId: null,
          title: "Weekly Sprint Sync — Notes",
          category: "Meeting Note",
          pinned: false,
          authorId: auth.user._id,
          authorName: auth.user.name,
          content:
            "## Highlights\n- Completed Design System refresh ahead of schedule.\n- Database compound indexes dropped dashboard query time significantly.\n\n## Action Items\n- Finalize invite email copy by Friday.\n- Review API rate limit documentation before launch.",
        },
      ]);
    }

    return NextResponse.json(
      {
        message: `Loaded ${createdProjectsCount} sample projects, ${createdTasksCount} tasks, and workspace docs.`,
        projectsCreated: createdProjectsCount,
        tasksCreated: createdTasksCount,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Seed workspace error:", error);
    return NextResponse.json(
      { error: "Failed to load sample workspace data." },
      { status: 500 }
    );
  }
}
