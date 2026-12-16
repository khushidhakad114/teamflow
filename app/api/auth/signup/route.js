import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import { setSessionCookie, signSessionToken } from "@/lib/auth";
import User from "@/models/User";
import Workspace from "@/models/Workspace";
import WorkspaceMember from "@/models/WorkspaceMember";

const AVATAR_COLORS = ["#2563eb", "#7c3aed", "#0d9488", "#db2777", "#ea580c"];

export async function POST(request) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const password = String(body.password || "");
    const workspaceName = String(body.workspaceName || "").trim();
    const jobTitle = String(body.jobTitle || "").trim() || "Product Builder";

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Full name must be at least 2 characters." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    await connectDB();

    const existing = await User.findOne({ email });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const avatarColor =
      AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

    const user = await User.create({
      name,
      email,
      passwordHash,
      jobTitle,
      avatarColor,
    });

    // Claim any pending workspace invitations for this email
    await WorkspaceMember.updateMany(
      { email, userId: null },
      { $set: { userId: user._id, status: "active", name } }
    );

    const invitedMembership = await WorkspaceMember.findOne({
      userId: user._id,
    });

    const resolvedWorkspaceName =
      workspaceName || `${name.split(" ")[0]}'s Workspace`;

    const workspace = await Workspace.create({
      name: resolvedWorkspaceName,
      ownerId: user._id,
    });

    await WorkspaceMember.create({
      workspaceId: workspace._id,
      userId: user._id,
      name,
      email,
      role: "owner",
      jobTitle,
      avatarColor,
      status: "active",
    });

    user.activeWorkspaceId =
      !workspaceName && invitedMembership
        ? invitedMembership.workspaceId
        : workspace._id;
    await user.save();

    const token = await signSessionToken({
      userId: String(user._id),
      email: user.email,
    });

    const response = NextResponse.json(
      {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          jobTitle: user.jobTitle,
          avatarColor: user.avatarColor,
          activeWorkspaceId: user.activeWorkspaceId,
        },
        workspace: {
          _id: workspace._id,
          name: workspace.name,
        },
      },
      { status: 201 }
    );

    setSessionCookie(response, token);
    return response;
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: "Failed to create account. Please try again." },
      { status: 500 }
    );
  }
}
