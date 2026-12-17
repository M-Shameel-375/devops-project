import { NextResponse } from "next/server";
import * as z from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { excludedPeople, liveListings, loadPeople, pairStatuses, toPostSummary, type LiveListing } from "@/modules/peer-to-peer/server/matching";
import { skillNameMap } from "@/modules/peer-to-peer/server/skills";
import type { SkillName } from "@/modules/peer-to-peer/lib/skills";
import type { ListingDetail, ProfilePost } from "@/modules/peer-to-peer/lib/swaps";
import { requireUser } from "@/shared/auth/user-auth";
import { chatForPair } from "@/modules/peer-to-peer/server/swap-tracks";
import { withHttpMetrics } from "@/lib/http-metrics";

const NOT_FOUND = { error: "This post isn't available any more." };
const MORE_POSTS = 4;

const toPost = (row: LiveListing, names: Map<string, SkillName>): ProfilePost => ({
  ...toPostSummary(row, names),
  description: row.description ?? "",
  years: row.years_experience,
  format: row.session_format,
  createdAt: row.created_at,
});

/** One live post with the person who posted it. Opening someone else's post counts as a view. */
async function __httpMetrics_GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const id = (await context.params).id;
  if (!z.uuid().safeParse(id).success) return NextResponse.json(NOT_FOUND, { status: 404 });

  const service = createAdminClient();
  try {
    const { data, error } = await liveListings(service).eq("id", id).maybeSingle();
    if (error) throw error;
    const row = data as unknown as LiveListing | null;
    if (!row) return NextResponse.json(NOT_FOUND, { status: 404 });

    const mine = row.user_id === user.id;
    if (!mine && (await excludedPeople(service, user.id)).has(row.user_id)) return NextResponse.json(NOT_FOUND, { status: 404 });

    const [{ data: others }, people, statuses, { data: profile }, { data: counts }] = await Promise.all([
      liveListings(service).eq("user_id", row.user_id).neq("id", id).order("created_at", { ascending: false }).limit(MORE_POSTS),
      loadPeople(service, [row.user_id]),
      pairStatuses(service, user.id),
      service.from("profiles").select("bio").eq("id", row.user_id).maybeSingle(),
      service.from("user_skills").select("view_count").eq("id", id).maybeSingle(),
    ]);
    const person = people.get(row.user_id);
    if (!person) return NextResponse.json(NOT_FOUND, { status: 404 });

    const otherRows = (others ?? []) as unknown as LiveListing[];
    const names = await skillNameMap([...new Set([row, ...otherRows].flatMap((item) => item.exchange_skill_ids))]);
    const views = Number(counts?.view_count ?? 0) + (mine ? 0 : 1);
    // Best effort: a missed count never stops the page from opening.
    if (!mine) {
      const { error: countError } = await service.from("user_skills").update({ view_count: views }).eq("id", id);
      if (countError) console.error("Failed to count a view.", countError);
    }

    const pairStatus = mine ? "none" : (statuses.get(row.user_id) ?? "none");
    let conversationId: string | null = null;
    if (pairStatus === "active") {
      const { data: swap } = await service
        .from("swap_requests")
        .select("id")
        .eq("status", "accepted")
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${row.user_id}),and(sender_id.eq.${row.user_id},receiver_id.eq.${user.id})`)
        .limit(1)
        .maybeSingle();
      if (swap) conversationId = (await chatForPair(service, user.id, row.user_id))?.id ?? null;
    }

    const detail: ListingDetail = {
      item: { ...toPost(row, names), person },
      bio: profile?.bio ?? "",
      views,
      pairStatus,
      conversationId,
      mine,
      morePosts: otherRows.map((item) => toPost(item, names)),
    };
    return NextResponse.json(detail, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load a post.", error);
    return NextResponse.json({ error: "Unable to load this post." }, { status: 500 });
  }
}

export const GET = withHttpMetrics("GET", "/api/explore/[id]", __httpMetrics_GET);
