import { NextResponse } from "next/server";
import * as z from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { refuseUserAction, requireAdmin } from "@/modules/admin/server/admin-auth";
import { LOG_WARNING, writeAdminLog } from "@/modules/admin/server/admin-log";
import { computeTrust, refreshTrust, REPORT_PENALTY, TRUST_ADJUSTMENT_LIMIT, TRUST_WEIGHTS } from "@/shared/trust/trust-score";
import { withHttpMetrics } from "@/lib/http-metrics";

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("adjust"), adjustment: z.number().int().min(-TRUST_ADJUSTMENT_LIMIT).max(TRUST_ADJUSTMENT_LIMIT), reason: z.string().trim().min(3).max(300) }),
  z.object({ action: z.literal("recalculate") }),
]);

async function loadTrust(userId: string) {
  const service = createAdminClient();
  const [breakdown, { data: profile }, { data: history }] = await Promise.all([
    computeTrust(service, userId),
    service.from("profiles").select("trust_score").eq("id", userId).maybeSingle(),
    service.from("trust_score_history").select("id, old_score, new_score, source, reason, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(30),
  ]);
  if (!breakdown) return null;
  return {
    saved: Number(profile?.trust_score ?? 0),
    score: breakdown.score,
    adjustment: breakdown.adjustment,
    penalty: breakdown.penalty,
    reportPenalty: REPORT_PENALTY,
    limit: TRUST_ADJUSTMENT_LIMIT,
    parts: breakdown.parts.map((part) => ({ key: part.key, weight: TRUST_WEIGHTS[part.key], points: Math.round(part.value * TRUST_WEIGHTS[part.key] * 10) / 10 })),
    history: (history ?? []).map((row) => ({ id: row.id as string, from: Number(row.old_score ?? 0), to: Number(row.new_score ?? 0), source: (row.source as string) ?? "", reason: (row.reason as string) ?? "", at: row.created_at as string })),
  };
}

/** How a member's Trust Score is made up, its recent changes, and any admin adjustment. */
async function __httpMetrics_GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await requireAdmin("viewer");
  if (actor instanceof NextResponse) return actor;
  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) return NextResponse.json({ error: "User account was not found." }, { status: 404 });

  const trust = await loadTrust(parsed.data);
  if (!trust) return NextResponse.json({ error: "User account was not found." }, { status: 404 });
  return NextResponse.json(trust, { headers: { "Cache-Control": "no-store" } });
}

/** Sets an admin adjustment (with a reason) or recalculates the score now. */
async function __httpMetrics_PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const actor = await requireAdmin("editor");
  if (actor instanceof NextResponse) return actor;
  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) return NextResponse.json({ error: "User account was not found." }, { status: 404 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: `Choose an adjustment between -${TRUST_ADJUSTMENT_LIMIT} and ${TRUST_ADJUSTMENT_LIMIT}, with a reason.` }, { status: 400 });

  const refused = await refuseUserAction(actor, parsed.data);
  if (refused) return refused;

  const service = createAdminClient();
  let logged = true;
  if (body.data.action === "adjust") {
    const { error } = await service.from("profiles").update({ trust_adjustment: body.data.adjustment }).eq("id", parsed.data);
    if (error) {
      console.error("Failed to save trust adjustment.", error);
      return NextResponse.json({ error: "The adjustment couldn't be saved. Has the latest database update been run?" }, { status: 500 });
    }
    const sign = body.data.adjustment > 0 ? "+" : "";
    await refreshTrust(service, parsed.data, "admin", `Admin adjustment ${sign}${body.data.adjustment}: ${body.data.reason}`);
    logged = await writeAdminLog({ actor, action: "trust_adjusted", targetUserId: parsed.data, reason: `${sign}${body.data.adjustment} points. ${body.data.reason}` });
  } else {
    await refreshTrust(service, parsed.data, "admin", "Recalculated by an admin");
    logged = await writeAdminLog({ actor, action: "trust_recalculated", targetUserId: parsed.data });
  }

  const trust = await loadTrust(parsed.data);
  return NextResponse.json({ ...trust, warning: logged ? undefined : LOG_WARNING });
}

export const GET = withHttpMetrics("GET", "/api/admin/users/[id]/trust", __httpMetrics_GET);
export const PATCH = withHttpMetrics("PATCH", "/api/admin/users/[id]/trust", __httpMetrics_PATCH);
