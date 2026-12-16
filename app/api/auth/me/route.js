import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import { requireAuth, setSessionCookie, signSessionToken } from "@/lib/auth";
import { isValidObjectId } from "@/lib/serialize";
import User from "@/models/User";
import WorkspaceMember from "@/models/WorkspaceMember";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  return NextResponse.json({
    user: auth.user,
    workspace: auth.workspace,
    membership: auth.membership,
    workspaces: auth.workspaces,
  });
}

export async function PATCH(request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    await connectDB();

    const user = await User.findById(auth.user._id);
    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (body.activeWorkspaceId) {
      if (!isValidObjectId(body.activeWorkspaceId)) {
        return NextResponse.json(
          { error: "Invalid workspace ID." },
          { status: 400 }
        );
      }
      const member = await WorkspaceMember.findOne({
        workspaceId: body.activeWorkspaceId,
        userId: user._id,
      });
      if (!member) {
        return NextResponse.json(
          { error: "Access denied to this workspace." },
          { status: 403 }
        );
      }
      user.activeWorkspaceId = member.workspaceId;
    }

    if (typeof body.name === "string") {
      const trimmed = body.name.trim();
      if (trimmed.length < 2) {
        return NextResponse.json(
          { error: "Name must be at least 2 characters." },
          { status: 400 }
        );
      }
      user.name = trimmed;
    }

    if (typeof body.jobTitle === "string") {
      user.jobTitle = body.jobTitle.trim() || "Product Builder";
    }

    if (typeof body.avatarColor === "string" && /^#[0-9a-fA-F]{6}$/.test(body.avatarColor)) {
      user.avatarColor = body.avatarColor;
    }

    if (body.newPassword) {
      const currentPassword = String(body.currentPassword || "");
      const newPassword = String(body.newPassword || "");
      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: "New password must be at least 6 characters." },
          { status: 400 }
        );
      }
      const valid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!valid) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 400 }
        );
      }
      user.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    await user.save();

    await WorkspaceMember.updateMany(
      { userId: user._id },
      {
        $set: {
          name: user.name,
          jobTitle: user.jobTitle,
          avatarColor: user.avatarColor,
        },
      }
    );

    const token = await signSessionToken({
      userId: String(user._id),
      email: user.email,
    });

    const response = NextResponse.json({
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        jobTitle: user.jobTitle,
        avatarColor: user.avatarColor,
        activeWorkspaceId: user.activeWorkspaceId,
      },
    });
    setSessionCookie(response, token);
    return response;
  } catch (error) {
    console.error("Update profile error:", error);
    return NextResponse.json(
      { error: "Failed to update profile." },
      { status: 500 }
    );
  }
}
