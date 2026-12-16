import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";

export const dynamic = "force-dynamic";

/**
 * Verifies live MongoDB connectivity for health monitoring.
 */
export async function GET() {
  const startedAt = Date.now();

  try {
    const conn = await connectDB();
    await conn.connection.db.admin().ping();

    return NextResponse.json(
      {
        ok: true,
        status: "connected",
        database: conn.connection.name,
        host: conn.connection.host,
        readyState: conn.connection.readyState,
        latencyMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("MongoDB health check failed:", error);
    return NextResponse.json(
      {
        ok: false,
        status: "disconnected",
        error: error?.message || "Failed to connect to MongoDB.",
        timestamp: new Date().toISOString(),
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}
