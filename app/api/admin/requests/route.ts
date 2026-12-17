import { NextResponse } from "next/server";
import * as z from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { SUPPORT_COLUMNS, toSupportRequest, type AdminSupportRequest, type SupportRow } from "@/shared/support/support";
import { withHttpMetrics } from "@/lib/http-metrics";

const querySchema = z.object({ status: z.enum(["all", "open", "in_progress", "closed"]).default("all") });

/** Help requests from members, newest first, with who sent them. */
async function __httpMetrics_GET(request: Request) {
  const actor = await requireAdmin("viewer");
  if (actor instanceof NextResponse) return actor;

  const params = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!params.success) return NextResponse.json({ error: "Those filters aren't valid." }, { status: 400 });

  const service = createAdminClient();
  let query = service.from("support_requests").select(SUPPORT_COLUMNS).order("created_at", { ascending: false }).limit(300);
  if (params.data.status !== "all") query = query.eq("status", params.data.status);

  const { data, error } = await query;
  if (error) {
    console.error("Failed to load help requests for admin.", error.code, error.message);
    const hint = error.code === "42P01" ? " Run the latest database update first." : "";
    return NextResponse.json({ error: `Unable to load requests.${hint}` }, { status: 500 });
  }

  const rows = (data ?? []) as SupportRow[];
  const ids = [...new Set(rows.flatMap((row) => [row.user_id, row.replied_by].filter(Boolean) as string[]))];
  const senders = [...new Set(rows.map((row) => row.user_id))];
  const [{ data: profiles }, emails] = await Promise.all([
    ids.length ? service.from("profiles").select("id, display_name, full_name").in("id", ids) : Promise.resolve({ data: [] as { id: string; display_name: string | null; full_name: string | null }[] }),
    // Emails live with the sign-in account, not the profile.
    Promise.all(senders.map(async (id) => [id, (await service.auth.admin.getUserById(id)).data.user?.email ?? ""] as const)).then((pairs) => new Map(pairs)),
  ]);
  const person = (id: string | null) => (profiles ?? []).find((item) => item.id === id);
  const nameOf = (id: string | null) => {
    const found = person(id);
    return found?.display_name || found?.full_name || "Removed account";
  };

  return NextResponse.json(
    rows.map((row): AdminSupportRequest => ({
      ...toSupportRequest(row),
      user: { id: row.user_id, name: nameOf(row.user_id), email: emails.get(row.user_id) ?? "" },
      repliedBy: row.replied_by ? nameOf(row.replied_by) : null,
    })),
    { headers: { "Cache-Control": "no-store" } },
  );
}

export const GET = withHttpMetrics("GET", "/api/admin/requests", __httpMetrics_GET);
