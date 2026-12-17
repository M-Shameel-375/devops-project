import { NextResponse } from "next/server";
import * as z from "zod";

import { MAX_LISTINGS_PER_USER } from "@/modules/peer-to-peer/lib/skills";
import { notifyNewMatches } from "@/modules/peer-to-peer/server/matching";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

/** Brings back a skill the user removed earlier. */
async function __httpMetrics_POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) return NextResponse.json({ error: "This skill wasn't found." }, { status: 404 });

  const service = createAdminClient();
  const { count } = await service.from("user_skills").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("archived_at", null);
  if ((count ?? 0) >= MAX_LISTINGS_PER_USER) {
    return NextResponse.json({ error: `You can list up to ${MAX_LISTINGS_PER_USER} skills.` }, { status: 400 });
  }

  const { data, error } = await service
    .from("user_skills")
    .update({ archived_at: null, updated_at: new Date().toISOString() })
    .eq("id", parsed.data)
    .eq("user_id", user.id)
    .not("archived_at", "is", null)
    .select("skill_id, type, visibility, moderation_status")
    .maybeSingle();

  if (error) {
    console.error("Failed to restore skill listing.", error);
    return NextResponse.json({ error: "Unable to restore this skill." }, { status: 500 });
  }

  if (!data) return NextResponse.json({ error: "This skill wasn't found." }, { status: 404 });

  if (data.visibility === "public" && data.moderation_status === "active") await notifyNewMatches(user.id, data.skill_id, data.type);

  return NextResponse.json({ success: true });
}

export const POST = withHttpMetrics("POST", "/api/me/skills/[id]/restore", __httpMetrics_POST);
