import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import {
  SESSION_COOKIE,
  signSessionToken,
  verifySessionToken,
} from "@/lib/jwt";
import User from "@/models/User";
import Workspace from "@/models/Workspace";
import WorkspaceMember from "@/models/WorkspaceMember";

export { SESSION_COOKIE, signSessionToken, verifySessionToken };

export function setSessionCookie(response, token) {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearSessionCookie(response) {
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Resolves the authenticated user and enforces authorized workspace membership.
 */
export async function getAuthContext() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload?.userId) return null;

  await connectDB();

  const user = await User.findById(payload.userId).select("-passwordHash");
  if (!user) return null;

  const memberships = await WorkspaceMember.find({ userId: user._id }).lean();
  if (memberships.length === 0) {
    const ws = await Workspace.create({
      name: `${user.name.split(" ")[0]}'s Workspace`,
      ownerId: user._id,
    });
    const member = await WorkspaceMember.create({
      workspaceId: ws._id,
      userId: user._id,
      name: user.name,
      email: user.email,
      role: "owner",
      jobTitle: user.jobTitle || "Workspace Owner",
      avatarColor: user.avatarColor || "#2563eb",
      status: "active",
    });
    user.activeWorkspaceId = ws._id;
    await user.save();

    return {
      user,
      workspace: ws.toObject(),
      membership: member.toObject(),
      workspaces: [ws.toObject()],
    };
  }

  const workspaceIds = memberships.map((m) => m.workspaceId);
  const workspaces = await Workspace.find({
    _id: { $in: workspaceIds },
  }).lean();

  let activeMembership = memberships.find(
    (m) =>
      user.activeWorkspaceId &&
      String(m.workspaceId) === String(user.activeWorkspaceId)
  );

  if (!activeMembership) {
    activeMembership = memberships[0];
    user.activeWorkspaceId = activeMembership.workspaceId;
    await user.save();
  }

  const activeWorkspace =
    workspaces.find(
      (w) => String(w._id) === String(activeMembership.workspaceId)
    ) || workspaces[0];

  return {
    user,
    workspace: activeWorkspace,
    membership: activeMembership,
    workspaces,
  };
}

export async function requireAuth() {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.workspace) {
    return {
      error: NextResponse.json(
        { error: "Unauthorized. Please sign in." },
        { status: 401 }
      ),
    };
  }
  return {
    user: ctx.user,
    workspace: ctx.workspace,
    workspaceId: ctx.workspace._id,
    membership: ctx.membership,
    workspaces: ctx.workspaces,
  };
}
