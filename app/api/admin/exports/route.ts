import { NextResponse } from "next/server";
import * as z from "zod";

import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { writeAdminLog } from "@/modules/admin/server/admin-log";
import { withHttpMetrics } from "@/lib/http-metrics";

const bodySchema = z.object({
  dataset: z.string().trim().min(1).max(60),
  title: z.string().trim().min(1).max(80),
  format: z.enum(["csv", "xlsx", "pdf", "json"]),
  rows: z.number().int().min(0).max(1_000_000),
  scope: z.enum(["view", "all"]).default("all"),
});

/** Records an export in the audit log. Files are made in the admin's browser from data they can already see. */
async function __httpMetrics_POST(request: Request) {
  const actor = await requireAdmin("viewer");
  if (actor instanceof NextResponse) return actor;

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "That export isn't valid." }, { status: 400 });

  const { title, format, rows, scope } = body.data;
  await writeAdminLog({
    actor,
    action: "data_exported",
    targetLabel: title,
    reason: `${rows} ${rows === 1 ? "row" : "rows"} as ${format.toUpperCase()}${scope === "view" ? ", filtered view" : ""}`,
  });

  return NextResponse.json({ ok: true });
}

export const POST = withHttpMetrics("POST", "/api/admin/exports", __httpMetrics_POST);
