import { NextResponse } from "next/server";
import * as z from "zod";

import { initialsFor } from "@/lib/initials";
import { excludedPeople, isBlockedBetween, loadPeople, pairStatuses, personSkillSets, toPostSummary } from "@/modules/peer-to-peer/server/matching";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PersonProfile, ProfilePost, ProfileReview } from "@/modules/peer-to-peer/lib/swaps";
import { requireUser } from "@/shared/auth/user-auth";
import { chatForPair } from "@/modules/peer-to-peer/server/swap-tracks";
import { looksLikeId, normalizeUsername, USERNAME_PATTERN } from "@/shared/account/username";
import { readLinks, readPortfolio } from "@/shared/account/portfolio";
import { withHttpMetrics } from "@/lib/http-metrics";

const NOT_FOUND = { error: "This person isn't available." };
const REVIEWS_SHOWN = 10;

/** A member's public profile, posts, track record and reviews, as another member sees them. */
async function __httpMetrics_GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  // Profiles open by username. Old links that use the id still work.
  const handle = decodeURIComponent((await context.params).id);
  const service = createAdminClient();
  let id: string | null = null;
  if (looksLikeId(handle)) id = z.uuid().safeParse(handle).success ? handle : null;
  else {
    const name = normalizeUsername(handle);
    if (USERNAME_PATTERN.test(name)) {
      const { data: found } = await service.from("profiles").select("id").eq("username", name).maybeSingle();
      id = (found?.id as string | undefined) ?? null;
    }
  }
  if (!id || id === user.id) return NextResponse.json(NOT_FOUND, { status: 404 });

  try {
    const [excluded, blocked] = await Promise.all([excludedPeople(service, user.id), isBlockedBetween(service, user.id, id)]);
    // Blocked people still show, marked, so the user can see why they can't send a request.
    if (excluded.has(id) && !blocked) return NextResponse.json(NOT_FOUND, { status: 404 });

    const [people, { listings, names, sets }, { data: profile }, statuses, { data: swaps }, { data: reviewRows }] = await Promise.all([
      loadPeople(service, [id]),
      personSkillSets(service, id),
      service.from("profiles").select("bio, username, created_at, total_swap_sessions, avg_swap_rating, banner_url, links, portfolio, portfolio_public").eq("id", id).maybeSingle(),
      pairStatuses(service, user.id),
      service.from("swap_requests").select("id, status, sender_id, receiver_id").or(`sender_id.eq.${id},receiver_id.eq.${id}`).eq("status", "accepted"),
      service.from("swap_reviews").select("reviewer_id, stars, body, created_at").eq("reviewee_id", id).order("created_at", { ascending: false }).limit(50),
    ]);

    const person = people.get(id);
    if (!person) return NextResponse.json(NOT_FOUND, { status: 404 });

    const reviewsAll = reviewRows ?? [];
    const { data: reviewers } = reviewsAll.length
      ? await service.from("profiles").select("id, display_name, full_name, avatar_url").in("id", [...new Set(reviewsAll.slice(0, REVIEWS_SHOWN).map((row) => row.reviewer_id))])
      : { data: [] as { id: string; display_name: string | null; full_name: string | null; avatar_url: string | null }[] };

    const shared = (swaps ?? []).find((swap) => [swap.sender_id, swap.receiver_id].includes(user.id));
    // Every swap between two people shares their one chat.
    const chat = shared ? await chatForPair(service, user.id, id) : null;

    const sorted = [...listings].sort((a, b) => b.created_at.localeCompare(a.created_at));
    const posts: ProfilePost[] = sorted.map((row) => ({
      ...toPostSummary(row, names),
      description: row.description ?? "",
      years: row.years_experience ?? null,
      format: row.session_format,
      createdAt: row.created_at,
    }));

    const reviews: ProfileReview[] = reviewsAll.slice(0, REVIEWS_SHOWN).map((row) => {
      const reviewer = (reviewers ?? []).find((item) => item.id === row.reviewer_id);
      const name = reviewer?.display_name || reviewer?.full_name || "Member";
      return { stars: row.stars, body: row.body, createdAt: row.created_at, reviewer: { name, initials: initialsFor(name), avatarUrl: reviewer?.avatar_url ?? null } };
    });

    const stars = reviewsAll.map((row) => row.stars);

    return NextResponse.json(
      {
        person,
        bio: profile?.bio ?? "",
        bannerUrl: profile?.banner_url ?? null,
        links: readLinks(profile?.links),
        portfolio: readPortfolio(profile?.portfolio),
        publicPage: Boolean(profile?.portfolio_public),
        username: profile?.username ?? "",
        joinedAt: profile?.created_at ?? null,
        stats: {
          completedSessions: profile?.total_swap_sessions ?? 0,
          avgRating: stars.length ? Math.round((stars.reduce((sum, value) => sum + value, 0) / stars.length) * 10) / 10 : Number(profile?.avg_swap_rating ?? 0),
          reviewCount: stars.length,
          activeSwaps: (swaps ?? []).filter((swap) => swap.status === "accepted").length,
        },
        reviews,
        availability: [...new Set(sorted.flatMap((row) => row.availability ?? []))],
        languages: [...new Set(sorted.flatMap((row) => row.languages ?? []))],
        conversationId: chat?.id ?? null,
        posts,
        teaches: [...sets.teach.values()],
        learns: [...sets.learn.values()],
        openToAny: sets.openToAny,
        pairStatus: statuses.get(id) ?? "none",
        blocked,
      } satisfies PersonProfile,
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Failed to load profile.", error);
    return NextResponse.json({ error: "Unable to load this profile." }, { status: 500 });
  }
}

export const GET = withHttpMetrics("GET", "/api/people/[id]", __httpMetrics_GET);
