import { NextResponse } from "next/server";
import * as z from "zod";

import { requireAdmin } from "@/modules/admin/server/admin-auth";
import type { AdminReport } from "@/modules/admin/lib/moderation";
import { REPORT_COLUMNS, toAdminReports, type ReportRow } from "@/modules/admin/server/reports";
import { createAdminClient } from "@/lib/supabase/admin";
import { withHttpMetrics } from "@/lib/http-metrics";

const querySchema = z.object({ status: z.enum(["open", "resolved", "dismissed", "all"]).default("open") });

/** The reports queue. "open" covers new reports and ones in review. */
async function __httpMetrics_GET(request: Request) {
  const actor = await requireAdmin("viewer");
  if (actor instanceof NextResponse) return actor;

  const params = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!params.success) return NextResponse.json({ error: "Those filters aren't valid." }, { status: 400 });

  const service = createAdminClient();
  let query = service.from("reports").select(REPORT_COLUMNS).order("created_at", { ascending: params.data.status === "open" }).limit(300);
  if (params.data.status === "open") query = query.in("status", ["pending", "reviewing"]);
  else if (params.data.status !== "all") query = query.eq("status", params.data.status);

  const { data, error } = await query;
  if (error) {
    console.error("Failed to load reports.", error);
    return NextResponse.json({ error: "Unable to load reports." }, { status: 500 });
  }

  const reports: AdminReport[] = await toAdminReports(service, (data ?? []) as ReportRow[]);
  return NextResponse.json(reports, { headers: { "Cache-Control": "no-store" } });
}

export const GET = withHttpMetrics("GET", "/api/admin/reports", __httpMetrics_GET);
