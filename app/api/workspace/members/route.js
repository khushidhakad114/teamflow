import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import Workspace from "@/models/Workspace";
import WorkspaceMember from "@/models/WorkspaceMember";
import User from "@/models/User";

const AVATAR_COLORS = ["#2563eb", "#7c3aed", "#0d9488", "#db2777", "#ea580c"];

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  await connectDB();
  const members = await WorkspaceMember.find({
    workspaceId: auth.workspaceId,
  })
    .sort({ role: 1, createdAt: 1 })
    .lean();

  return NextResponse.json({
    workspace: auth.workspace,
    members,
  });
}

export async function POST(request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const role = ["admin", "member"].includes(body.role) ? body.role : "member";
    const jobTitle = String(body.jobTitle || "").trim() || "Team Member";

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Member name must be at least 2 characters." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    await connectDB();

    const existing = await WorkspaceMember.findOne({
      workspaceId: auth.workspaceId,
      email,
    });
    if (existing) {
      return NextResponse.json(
        { error: "This email is already a member of the workspace." },
        { status: 409 }
      );
    }

    const linkedUser = await User.findOne({ email }).select("-passwordHash");
    const avatarColor =
      linkedUser?.avatarColor ||
      AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

    const member = await WorkspaceMember.create({
      workspaceId: auth.workspaceId,
      userId: linkedUser ? linkedUser._id : null,
      name: linkedUser ? linkedUser.name : name,
      email,
      role,
      jobTitle: linkedUser?.jobTitle || jobTitle,
      avatarColor,
      status: linkedUser ? "active" : "invited",
    });

    await logActivity({
      workspaceId: auth.workspaceId,
      actorId: auth.user._id,
      actorName: auth.user.name,
      type: "member_added",
      message: `${auth.user.name} added ${member.name} to the workspace`,
    });

    return NextResponse.json({ member }, { status: 201 });
  } catch (error) {
    console.error("Add member error:", error);
    return NextResponse.json(
      { error: "Failed to add workspace member." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const action = body.action || "rename";

    await connectDB();

    if (action === "create_workspace") {
      const wsName = String(body.name || "").trim();
      if (wsName.length < 2) {
        return NextResponse.json(
          { error: "Workspace name must be at least 2 characters." },
          { status: 400 }
        );
      }

      const ws = await Workspace.create({
        name: wsName,
        ownerId: auth.user._id,
      });

      await WorkspaceMember.create({
        workspaceId: ws._id,
        userId: auth.user._id,
        name: auth.user.name,
        email: auth.user.email,
        role: "owner",
        jobTitle: auth.user.jobTitle || "Owner",
        avatarColor: auth.user.avatarColor || "#2563eb",
        status: "active",
      });

      await User.findByIdAndUpdate(auth.user._id, {
        activeWorkspaceId: ws._id,
      });

      return NextResponse.json({ workspace: ws }, { status: 201 });
    }

    const name = String(body.name || "").trim();
    if (name.length < 2) {
      return NextResponse.json(
        { error: "Workspace name must be at least 2 characters." },
        { status: 400 }
      );
    }

    if (!["owner", "admin"].includes(auth.membership.role)) {
      return NextResponse.json(
        { error: "Only workspace owners or admins can rename the workspace." },
        { status: 403 }
      );
    }

    const updated = await Workspace.findByIdAndUpdate(
      auth.workspaceId,
      { name },
      { new: true }
    );

    return NextResponse.json({ workspace: updated });
  } catch (error) {
    console.error("Workspace update error:", error);
    return NextResponse.json(
      { error: "Failed to update workspace." },
      { status: 500 }
    );
  }
}
