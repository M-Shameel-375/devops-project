import { NextResponse } from "next/server";

import { loadSessions } from "@/modules/peer-to-peer/server/sessions";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

/** Your swap sessions, and the open swaps you can schedule a session in. */
async function __httpMetrics_GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  try {
    return NextResponse.json(await loadSessions(user.id), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load sessions.", error);
    return NextResponse.json({ error: "Unable to load your sessions." }, { status: 500 });
  }
}

export const GET = withHttpMetrics("GET", "/api/sessions", __httpMetrics_GET);
