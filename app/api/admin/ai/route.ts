import { NextResponse } from "next/server";
import * as z from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { LOG_WARNING, writeAdminLog } from "@/modules/admin/server/admin-log";
import type { AdminAiOverview, AdminAiRequest } from "@/modules/admin/lib/api-types";
import { aiProviderInfo } from "@/shared/ai/ai-client";
import { forgetAiSettings, loadAiSettings } from "@/shared/ai/ai-server";
import { withHttpMetrics } from "@/lib/http-metrics";

const DAY = 86_400_000;
const HISTORY_DAYS = 30;

type RequestRow = {
  id: string;
  user_id: string | null;
  conversation_id: string | null;
  kind: "ask" | "notes";
  visibility: "private" | "shared" | null;
  status: AdminAiRequest["status"];
  model: string | null;
  prompt_tokens: number | null;
  completion_tokens: number | null;
  latency_ms: number | null;
  error: string | null;
  created_at: string;
};

/** AI settings, the provider in use, and usage. Questions and answers are never shown here. */
async function __httpMetrics_GET() {
  const actor = await requireAdmin("viewer");
  if (actor instanceof NextResponse) return actor;

  const service = createAdminClient();
  const since = new Date(Date.now() - HISTORY_DAYS * DAY).toISOString();
  const [settings, { data, error }, { count: sharedAnswers }, { count: notes }] = await Promise.all([
    loadAiSettings(service, true),
    service
      .from("ai_requests")
      .select("id, user_id, conversation_id, kind, visibility, status, model, prompt_tokens, completion_tokens, latency_ms, error, created_at")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(5000),
    service.from("chat_messages").select("id", { count: "exact", head: true }).eq("is_ai", true),
    service.from("chat_ai_notes").select("id", { count: "exact", head: true }),
  ]);

  if (error) {
    console.error("Unable to load AI usage.", error.message);
    return NextResponse.json({ error: "AI usage isn't available. Run the AI database migration first." }, { status: 500 });
  }

  const rows = (data ?? []) as RequestRow[];
  const userIds = [...new Set(rows.map((row) => row.user_id).filter(Boolean))] as string[];
  const { data: profiles } = userIds.length
    ? await service.from("profiles").select("id, display_name, full_name, username").in("id", userIds)
    : { data: [] as { id: string; display_name: string | null; full_name: string | null; username: string | null }[] };
  const nameOf = new Map((profiles ?? []).map((row) => [row.id, row.display_name || row.full_name || row.username || "Member"]));

  const today = Date.parse(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`);
  const todays = rows.filter((row) => Date.parse(row.created_at) >= today);
  const ok = rows.filter((row) => row.status === "ok");
  const latencies = ok.map((row) => row.latency_ms).filter((value): value is number => typeof value === "number");

  const daily = Array.from({ length: 14 }, (_, index) => {
    const start = today - (13 - index) * DAY;
    const inDay = rows.filter((row) => {
      const at = Date.parse(row.created_at);
      return at >= start && at < start + DAY;
    });
    return {
      date: new Date(start).toISOString().slice(0, 10),
      asks: inDay.filter((row) => row.kind === "ask" && row.status === "ok").length,
      notes: inDay.filter((row) => row.kind === "notes" && row.status === "ok").length,
      failed: inDay.filter((row) => row.status === "error").length,
    };
  });

  const perUser = new Map<string, number>();
  ok.forEach((row) => row.user_id && perUser.set(row.user_id, (perUser.get(row.user_id) ?? 0) + 1));

  const overview: AdminAiOverview = {
    settings,
    provider: aiProviderInfo(),
    stats: {
      asksToday: todays.filter((row) => row.kind === "ask" && row.status === "ok").length,
      notesToday: todays.filter((row) => row.kind === "notes" && row.status === "ok").length,
      failedToday: todays.filter((row) => row.status === "error").length,
      limitedToday: todays.filter((row) => row.status === "limited").length,
      peopleToday: new Set(todays.map((row) => row.user_id)).size,
      requests30d: ok.length,
      tokens30d: ok.reduce((sum, row) => sum + (row.prompt_tokens ?? 0) + (row.completion_tokens ?? 0), 0),
      averageLatencyMs: latencies.length ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length) : null,
      sharedShare: ok.length ? Math.round((ok.filter((row) => row.visibility === "shared").length / ok.length) * 100) : 0,
      sharedAnswers: sharedAnswers ?? 0,
      notes: notes ?? 0,
    },
    daily,
    topUsers: [...perUser.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, requests]) => ({ id, name: nameOf.get(id) ?? "Member", requests })),
    requests: rows.slice(0, 500).map((row) => ({
      id: row.id,
      userId: row.user_id,
      user: row.user_id ? nameOf.get(row.user_id) ?? "Member" : "Deleted account",
      conversationId: row.conversation_id,
      kind: row.kind,
      visibility: row.visibility,
      status: row.status,
      model: row.model,
      promptTokens: row.prompt_tokens,
      completionTokens: row.completion_tokens,
      latencyMs: row.latency_ms,
      error: row.error,
      createdAt: row.created_at,
    })),
  };

  return NextResponse.json(overview, { headers: { "Cache-Control": "no-store" } });
}

const patchSchema = z
  .object({
    assistantEnabled: z.boolean().optional(),
    notesEnabled: z.boolean().optional(),
    dailyAsks: z.number().int().min(1).max(500).optional(),
    dailyNotes: z.number().int().min(1).max(100).optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), { message: "Nothing to change." });

/** Turns the assistant or notes on and off, and sets the daily limits. Editors and above. */
async function __httpMetrics_PATCH(request: Request) {
  const actor = await requireAdmin("editor");
  if (actor instanceof NextResponse) return actor;

  const body = patchSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "Those settings aren't valid." }, { status: 400 });

  const service = createAdminClient();
  const before = await loadAiSettings(service, true);
  const change = body.data;
  const { error } = await service
    .from("ai_settings")
    .update({
      ...(change.assistantEnabled !== undefined ? { assistant_enabled: change.assistantEnabled } : {}),
      ...(change.notesEnabled !== undefined ? { notes_enabled: change.notesEnabled } : {}),
      ...(change.dailyAsks !== undefined ? { daily_asks: change.dailyAsks } : {}),
      ...(change.dailyNotes !== undefined ? { daily_notes: change.dailyNotes } : {}),
      updated_at: new Date().toISOString(),
      updated_by: actor.user.id,
    })
    .eq("id", true);

  if (error) {
    console.error("Unable to save AI settings.", error.message);
    return NextResponse.json({ error: "Unable to save the AI settings." }, { status: 500 });
  }
  forgetAiSettings();

  const parts = [
    change.assistantEnabled !== undefined && change.assistantEnabled !== before.assistantEnabled && `assistant ${change.assistantEnabled ? "on" : "off"}`,
    change.notesEnabled !== undefined && change.notesEnabled !== before.notesEnabled && `notes ${change.notesEnabled ? "on" : "off"}`,
    change.dailyAsks !== undefined && change.dailyAsks !== before.dailyAsks && `questions per day ${before.dailyAsks} to ${change.dailyAsks}`,
    change.dailyNotes !== undefined && change.dailyNotes !== before.dailyNotes && `notes per day ${before.dailyNotes} to ${change.dailyNotes}`,
  ].filter(Boolean);

  const logged = await writeAdminLog({ actor, action: "ai_settings_changed", targetLabel: "AI assistant", reason: parts.join(", ") || "No change" });
  return NextResponse.json({ settings: await loadAiSettings(service, true), ...(logged ? {} : { warning: LOG_WARNING }) });
}

export const GET = withHttpMetrics("GET", "/api/admin/ai", __httpMetrics_GET);
export const PATCH = withHttpMetrics("PATCH", "/api/admin/ai", __httpMetrics_PATCH);
