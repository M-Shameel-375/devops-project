import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { loadPeople } from "@/modules/peer-to-peer/server/matching";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

/** The people you've blocked, so you can unblock them. */
async function __httpMetrics_GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const service = createAdminClient();
  const { data, error } = await service.from("blocks").select("blocked_user_id").eq("blocker_id", user.id);
  if (error) {
    console.error("Failed to load blocked people.", error);
    return NextResponse.json({ error: "Unable to load the people you've blocked." }, { status: 500 });
  }

  const rows = (data ?? []).filter((row) => row.blocked_user_id);
  const people = await loadPeople(service, rows.map((row) => row.blocked_user_id as string));
  const blocked = rows.flatMap((row) => {
    const person = people.get(row.blocked_user_id as string);
    return person ? [{ id: person.id, name: person.name, initials: person.initials, avatarUrl: person.avatarUrl }] : [];
  });
  return NextResponse.json(blocked, { headers: { "Cache-Control": "no-store" } });
}

export const GET = withHttpMetrics("GET", "/api/me/blocks", __httpMetrics_GET);
