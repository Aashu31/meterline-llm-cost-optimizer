import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/lib/db";

export async function GET() {
  const dbHealthy = await checkDatabaseHealth();
  if (!dbHealthy) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "DB_UNAVAILABLE",
          message: "Database is unavailable.",
        },
      },
      { status: 503 },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      status: "healthy",
      db: "connected",
      time: new Date().toISOString(),
    },
    { status: 200 },
  );
}
