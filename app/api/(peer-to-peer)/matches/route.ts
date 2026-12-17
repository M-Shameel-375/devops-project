import { NextResponse } from "next/server";

import { findMatches } from "@/modules/peer-to-peer/server/matching";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

async function __httpMetrics_GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  try {
    return NextResponse.json(await findMatches(user.id), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load matches.", error);
    return NextResponse.json({ error: "Unable to load your matches." }, { status: 500 });
  }
}

export const GET = withHttpMetrics("GET", "/api/matches", __httpMetrics_GET);
