import { NextResponse } from "next/server";
import * as z from "zod";

import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { LOG_WARNING, writeAdminLog } from "@/modules/admin/server/admin-log";
import type { AdminReportDetail, ReportedMessage } from "@/modules/admin/lib/moderation";
import { REPORT_COLUMNS, toAdminReports, type ReportRow } from "@/modules/admin/server/reports";
import type { ChatMessageType } from "@/shared/chat/chat";
import { notify } from "@/shared/notifications/notify";
import { createAdminClient } from "@/lib/supabase/admin";
import { withHttpMetrics } from "@/lib/http-metrics";

type Context = { params: Promise<{ id: string }> };

const NOT_FOUND = { error: "This report wasn't found." };
const CHAT_LIMIT = 500;

async function loadReport(context: Context) {
  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) return null;

  const service = createAdminClient();
  const { data } = await service.from("reports").select(REPORT_COLUMNS).eq("id", parsed.data).maybeSingle();
  return data ? { service, row: data as ReportRow } : null;
}

/**
 * One report. For a chat report, editors also get the conversation, and that view is
 * written to the audit log. This is the only way an admin can read a chat.
 */
async function __httpMetrics_GET(_request: Request, context: Context) {
  const actor = await requireAdmin("viewer");
  if (actor instanceof NextResponse) return actor;

  const found = await loadReport(context);
  if (!found) return NextResponse.json(NOT_FOUND, { status: 404 });

  const { service, row } = found;
  const [report] = await toAdminReports(service, [row]);
  let conversation: AdminReportDetail["conversation"] = null;

  if (report.conversationId && actor.access !== "viewer") {
    const [{ data: chat }, { data: messages }] = await Promise.all([
      service.from("chat_conversations").select("id, locked_at, lock_reason").eq("id", report.conversationId).maybeSingle(),
      service
        .from("chat_messages")
        .select("id, sender_id, message_type, content, media_url, created_at, deleted_at, is_flagged")
        .eq("conversation_id", report.conversationId)
        .order("created_at", { ascending: false })
        .limit(CHAT_LIMIT),
    ]);

    if (chat) {
      conversation = {
        id: chat.id,
        lockedAt: chat.locked_at,
        lockReason: chat.lock_reason,
        // Admins see deleted messages too, since a deletion may hide what was reported.
        messages: (messages ?? []).reverse().map((message): ReportedMessage => ({
          id: message.id,
          senderId: message.sender_id,
          type: message.message_type as ChatMessageType,
          content: message.content,
          mediaUrl: message.media_url,
          createdAt: message.created_at,
          deleted: Boolean(message.deleted_at),
          flagged: Boolean(message.is_flagged),
        })),
      };

      await writeAdminLog({ actor, action: "report_chat_viewed", targetUserId: report.reported.id || null, targetLabel: `Chat of ${report.reported.name}`, reason: `Report ${report.id.slice(0, 8)}` });
      if (row.status === "pending") await service.from("reports").update({ status: "reviewing" }).eq("id", row.id).eq("status", "pending");
    }
  }

  return NextResponse.json({ ...report, status: conversation && report.status === "pending" ? "reviewing" : report.status, conversation } satisfies AdminReportDetail, {
    headers: { "Cache-Control": "no-store" },
  });
}

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), status: z.enum(["reviewing", "resolved", "dismissed"]), note: z.string().trim().max(1000).optional() }),
  z.object({ action: z.literal("warn"), message: z.string().trim().min(10, "Write at least a short warning.").max(500) }),
  z.object({ action: z.literal("remove_message"), messageId: z.uuid(), note: z.string().trim().max(500).optional() }),
]);

/** Changes a report's status, warns the reported member, or removes a reported message. */
async function __httpMetrics_PATCH(request: Request, context: Context) {
  const actor = await requireAdmin("editor");
  if (actor instanceof NextResponse) return actor;

  const found = await loadReport(context);
  if (!found) return NextResponse.json(NOT_FOUND, { status: 404 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "That action isn't valid." }, { status: 400 });

  const { service, row } = found;
  const input = body.data;
  let logged = true;

  if (input.action === "status") {
    const closing = input.status !== "reviewing";
    const { error } = await service
      .from("reports")
      .update({ status: input.status, resolution_note: input.note || null, resolved_by: closing ? actor.user.id : null, resolved_at: closing ? new Date().toISOString() : null })
      .eq("id", row.id);
    if (error) {
      console.error("Failed to update report.", error);
      return NextResponse.json({ error: "Unable to update this report." }, { status: 500 });
    }

    if (closing && row.reporter_id) {
      await notify([{
        userId: row.reporter_id,
        type: "report_update",
        title: input.status === "resolved" ? "Your report was reviewed" : "Your report was closed",
        body: input.status === "resolved" ? "Thank you. An admin reviewed it and took action." : "An admin reviewed it and found no rule was broken.",
        link: "/dashboard",
      }]);
    }

    logged = await writeAdminLog({ actor, action: "report_updated", targetUserId: row.reported_user_id, targetLabel: `Report ${row.id.slice(0, 8)}`, reason: `${input.status}${input.note ? `: ${input.note}` : ""}` });
  }

  if (input.action === "warn") {
    if (!row.reported_user_id) return NextResponse.json({ error: "This account no longer exists." }, { status: 409 });
    await notify([{ userId: row.reported_user_id, type: "admin_warning", title: "A warning from the Skill-Verse team", body: input.message, link: "/dashboard" }]);
    logged = await writeAdminLog({ actor, action: "user_warned", targetUserId: row.reported_user_id, targetLabel: null, reason: input.message });
  }

  if (input.action === "remove_message") {
    if (row.reference_type !== "conversation" || !row.reference_id) return NextResponse.json({ error: "This report isn't about a chat." }, { status: 400 });

    const { data, error } = await service
      .from("chat_messages")
      .update({ deleted_at: new Date().toISOString(), content: "", media_url: null })
      .eq("id", input.messageId)
      .eq("conversation_id", row.reference_id)
      .select("sender_id")
      .maybeSingle();
    if (error || !data) return NextResponse.json({ error: "That message wasn't found." }, { status: 404 });

    logged = await writeAdminLog({ actor, action: "message_removed", targetUserId: data.sender_id, targetLabel: `Report ${row.id.slice(0, 8)}`, reason: input.note ?? null });
  }

  return NextResponse.json({ success: true, warning: logged ? undefined : LOG_WARNING });
}

export const GET = withHttpMetrics("GET", "/api/admin/reports/[id]", __httpMetrics_GET);
export const PATCH = withHttpMetrics("PATCH", "/api/admin/reports/[id]", __httpMetrics_PATCH);
