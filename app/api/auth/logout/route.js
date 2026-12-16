import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  clearSessionCookie,
  deleteSession,
} from "@/lib/auth";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (token) {
      await deleteSession(token);
    }
  } catch (error) {
    console.error("Logout session cleanup error:", error);
  }

  const response = NextResponse.json({ success: true });
  clearSessionCookie(response);
  return response;
}
