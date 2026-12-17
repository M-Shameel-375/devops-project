import { NextResponse } from "next/server";
import * as z from "zod";

import { skillNameMap } from "@/modules/peer-to-peer/server/skills";
import { liveListings, loadPeople, toPostSummary, type LiveListing } from "@/modules/peer-to-peer/server/matching";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ExploreItem } from "@/modules/peer-to-peer/lib/swaps";
import { requireUser } from "@/shared/auth/user-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

const PAGE_SIZE = 24;

const querySchema = z.object({
  type: z.enum(["all", "teach", "learn"]).default("all"),
  q: z.string().trim().max(60).default(""),
  category: z.string().trim().max(60).default(""),
  level: z.enum(["", "beginner", "intermediate", "advanced", "expert"]).default(""),
  availability: z.enum(["", "weekdays", "weeknights", "weekends", "flexible"]).default(""),
  /** Where the last page ended: "time|id". Empty for the first page. */
  cursor: z.string().max(80).default(""),
});

const cursorSchema = z.tuple([z.iso.datetime({ offset: true }), z.uuid()]);

/**
 * The feed of other people's live offers (teach) and requests (learn).
 * The database picks the page, newest first, skipping banned, private and blocked members,
 * and continues from a cursor, so it stays quick however many listings there are.
 */
async function __httpMetrics_GET(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const params = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!params.success) return NextResponse.json({ error: "Those filters aren't valid." }, { status: 400 });

  const { type, q, category, level, availability, cursor } = params.data;
  const after = cursor ? cursorSchema.safeParse(cursor.split("|")) : null;
  if (after && !after.success) return NextResponse.json({ error: "That page isn't valid." }, { status: 400 });

  const service = createAdminClient();

  try {
    const { data: page, error } = await service.rpc("explore_feed", {
      p_user: user.id,
      p_type: type === "all" ? null : type,
      // Wildcards typed by the visitor are searched for literally.
      p_query: q ? q.replace(/[%_\\]/g, "\\$&") : null,
      p_category: category || null,
      p_level: level || null,
      p_availability: availability || null,
      p_before_at: after?.success ? after.data[0] : null,
      p_before_id: after?.success ? after.data[1] : null,
      p_limit: PAGE_SIZE + 1,
    });
    if (error) throw error;

    const found = (page ?? []) as { id: string; created_at: string }[];
    const ids = found.slice(0, PAGE_SIZE).map((row) => row.id);
    const last = found[PAGE_SIZE - 1];
    const nextCursor = found.length > PAGE_SIZE && last ? `${last.created_at}|${last.id}` : null;
    if (ids.length === 0) return NextResponse.json({ items: [], nextCursor: null }, { headers: { "Cache-Control": "no-store" } });

    const { data: rows, error: rowsError } = await liveListings(service).in("id", ids);
    if (rowsError) throw rowsError;

    // Keep the database's order.
    const byId = new Map(((rows ?? []) as unknown as LiveListing[]).map((row) => [row.id, row]));
    const pageRows = ids.map((id) => byId.get(id)).filter(Boolean) as LiveListing[];
    const [people, names] = await Promise.all([
      loadPeople(service, [...new Set(pageRows.map((row) => row.user_id))]),
      skillNameMap([...new Set(pageRows.flatMap((row) => row.exchange_skill_ids))]),
    ]);

    const items: ExploreItem[] = pageRows.flatMap((row) => {
      const person = people.get(row.user_id);
      if (!person) return [];
      return [{ ...toPostSummary(row, names), description: row.description ?? "", years: row.years_experience, format: row.session_format, createdAt: row.created_at, person }];
    });

    return NextResponse.json({ items, nextCursor }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load the explore feed.", error);
    return NextResponse.json({ error: "Unable to load offers and requests." }, { status: 500 });
  }
}

export const GET = withHttpMetrics("GET", "/api/explore", __httpMetrics_GET);
