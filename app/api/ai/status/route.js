import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { isAiConfigured } from "@/lib/ai";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  return NextResponse.json({
    configured: isAiConfigured(),
  });
}
