import { NextResponse } from "next/server";
import * as z from "zod";

import type { AdminListing } from "@/modules/admin/lib/api-types";
import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { skillNames } from "@/modules/peer-to-peer/server/swap-requests";
import { createAdminClient } from "@/lib/supabase/admin";
import { withHttpMetrics } from "@/lib/http-metrics";

const querySchema = z.object({
  status: z.enum(["active", "removed", "archived", "all"]).default("active"),
  type: z.enum(["all", "teach", "learn"]).default("all"),
});


/** Every member's offers (teach) and requests (learn), for moderation. */
async function __httpMetrics_GET(request: Request) {
  const actor = await requireAdmin("viewer");
  if (actor instanceof NextResponse) return actor;

  const params = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!params.success) return NextResponse.json({ error: "Those filters aren't valid." }, { status: 400 });

  const service = createAdminClient();
  let query = service
    .from("user_skills")
    .select("id, user_id, type, experience_level, visibility, moderation_status, moderation_reason, archived_at, created_at, exchange_skill_ids, open_to_any, skills(name, category)")
    .order("created_at", { ascending: false })
    .limit(500);

  if (params.data.type !== "all") query = query.eq("type", params.data.type);
  if (params.data.status === "active") query = query.is("archived_at", null).eq("moderation_status", "active");
  if (params.data.status === "removed") query = query.eq("moderation_status", "removed");
  if (params.data.status === "archived") query = query.not("archived_at", "is", null);

  const { data, error } = await query;
  if (error) {
    console.error("Failed to load listings for admin.", error);
    return NextResponse.json({ error: "Unable to load listings." }, { status: 500 });
  }

  const rows = (data ?? []) as unknown as {
    id: string;
    user_id: string;
    type: "teach" | "learn";
    experience_level: string;
    visibility: "public" | "hidden";
    moderation_status: "active" | "removed";
    moderation_reason: string | null;
    archived_at: string | null;
    created_at: string;
    exchange_skill_ids: string[] | null;
    open_to_any: boolean | null;
    skills: { name: string; category: string } | null;
  }[];

  // The owners and the skill names only need the rows, so they load together.
  const [{ data: owners }, exchangeNames] = await Promise.all([
    service.from("profiles").select("id, display_name, full_name, username").in("id", [...new Set(rows.map((row) => row.user_id))]),
    skillNames(service, rows.flatMap((row) => row.exchange_skill_ids ?? [])),
  ]);
  const ownerById = new Map((owners ?? []).map((owner) => [owner.id, owner]));

  return NextResponse.json(
    rows.map((row): AdminListing => {
      const owner = ownerById.get(row.user_id);
      return {
        id: row.id,
        skillName: row.skills?.name ?? "Unknown skill",
        category: row.skills?.category ?? "",
        type: row.type,
        level: row.experience_level,
        visibility: row.visibility,
        moderationStatus: row.moderation_status,
        moderationReason: row.moderation_reason,
        archivedAt: row.archived_at,
        createdAt: row.created_at,
        exchange: (row.exchange_skill_ids ?? []).map((id) => exchangeNames.get(id)).filter(Boolean) as string[],
        openToAny: Boolean(row.open_to_any),
        owner: { id: row.user_id, name: owner?.display_name || owner?.full_name || "Removed account", username: owner?.username ?? "" },
      };
    }),
    { headers: { "Cache-Control": "no-store" } },
  );
}

export const GET = withHttpMetrics("GET", "/api/admin/listings", __httpMetrics_GET);
