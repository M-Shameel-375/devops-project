import type { AdminReport, ReportStatus } from "@/modules/admin/lib/moderation";
import { personOrRemoved, personRefs } from "@/modules/admin/server/moderation";
import { createAdminClient } from "@/lib/supabase/admin";

type Service = ReturnType<typeof createAdminClient>;

export interface ReportRow {
  id: string;
  reporter_id: string | null;
  reported_user_id: string | null;
  reason_category: string;
  description: string | null;
  status: ReportStatus;
  reference_type: string | null;
  reference_id: string | null;
  content_type: string | null;
  content_id: string | null;
  created_at: string;
  resolved_at: string | null;
  resolution_note: string | null;
}

export const REPORT_COLUMNS =
  "id, reporter_id, reported_user_id, reason_category, description, status, reference_type, reference_id, content_type, content_id, created_at, resolved_at, resolution_note";

export async function toAdminReports(service: Service, rows: ReportRow[]): Promise<AdminReport[]> {
  if (rows.length === 0) return [];

  const reportedIds = [...new Set(rows.map((row) => row.reported_user_id).filter(Boolean) as string[])];
  const [people, { data: against }] = await Promise.all([
    personRefs(service, rows.flatMap((row) => [row.reporter_id, row.reported_user_id])),
    service.from("reports").select("reported_user_id").in("reported_user_id", reportedIds),
  ]);

  return rows.map((row) => ({
    id: row.id,
    reporter: personOrRemoved(people, row.reporter_id),
    reported: personOrRemoved(people, row.reported_user_id),
    reason: row.reason_category,
    description: row.description,
    status: row.status,
    conversationId: row.reference_type === "conversation" ? row.reference_id : null,
    messageId: row.content_type === "message" ? row.content_id : null,
    createdAt: row.created_at,
    resolvedAt: row.resolved_at,
    resolutionNote: row.resolution_note,
    reportsAgainst: (against ?? []).filter((item) => item.reported_user_id === row.reported_user_id).length,
  }));
}
