import { NextResponse } from "next/server";

import { loadSessions } from "@/modules/peer-to-peer/server/sessions";
import { requireUser } from "@/shared/auth/user-auth";

/** Your swap sessions, and the open swaps you can schedule a session in. */
export async function GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  try {
    return NextResponse.json(await loadSessions(user.id), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load sessions.", error);
    return NextResponse.json({ error: "Unable to load your sessions." }, { status: 500 });
  }
}
