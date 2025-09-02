import { NextResponse } from "next/server";
import { getConnectionStats } from "@/lib/db-utils";

export async function GET() {
  try {
    const stats = getConnectionStats();
    return NextResponse.json({
      ...stats,
      timeUntilResetMinutes: Math.round(stats.timeUntilReset / 60000),
      connectionLimitUtilization: `${stats.hourlyConnections}/500 (${Math.round((stats.hourlyConnections / 500) * 100)}%)`
    });
  } catch (error) {
    return NextResponse.json({ error: "Failed to get connection stats" }, { status: 500 });
  }
}