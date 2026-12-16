import { cache } from "react";

import { initialsFor } from "@/lib/initials";
import { createAdminClient } from "@/lib/supabase/admin";
import { liveListings, type LiveListing } from "@/modules/peer-to-peer/server/matching";
import { readLinks, readPortfolio, type PortfolioItem, type ProfileLink } from "@/shared/account/portfolio";
import { normalizeUsername, USERNAME_PATTERN } from "@/shared/account/username";

export interface PublicProfile {
  id: string;
  name: string;
  username: string;
  initials: string;
  avatarUrl: string | null;
  bannerUrl: string | null;
  headline: string;
  location: string;
  bio: string;
  joinedAt: string;
  links: ProfileLink[];
  portfolio: PortfolioItem[];
  teaches: { name: string; level: string; category: string; description: string; years: number | null }[];
  learns: string[];
  stats: { sessions: number; rating: number; reviews: number; trust: number };
  reviews: { stars: number; body: string; by: string; at: string }[];
}

const REVIEWS_SHOWN = 4;

/**
 * A member's public portfolio, for anyone with the link.
 * Only when they turned the page on, their profile isn't private, and the account is in good standing.
 */
export const loadPublicProfile = cache(async (handle: string): Promise<PublicProfile | null> => {
  const username = normalizeUsername(decodeURIComponent(handle));
  if (!USERNAME_PATTERN.test(username)) return null;

  const service = createAdminClient();
  const { data: profile } = await service
    .from("profiles")
    .select("id, username, display_name, full_name, avatar_url, banner_url, headline, location, bio, created_at, links, portfolio, portfolio_public, is_banned, trust_score, avg_swap_rating, total_swap_sessions")
    .eq("username", username)
    .maybeSingle();
  if (!profile || !profile.portfolio_public || profile.is_banned) return null;

  const [{ data: prefs }, { data: listings }, { data: reviewRows, count }] = await Promise.all([
    service.from("user_preferences").select("profile_visibility").eq("user_id", profile.id).maybeSingle(),
    liveListings(service).eq("user_id", profile.id).order("created_at", { ascending: false }),
    service.from("swap_reviews").select("stars, body, created_at, reviewer_id", { count: "exact" }).eq("reviewee_id", profile.id).order("created_at", { ascending: false }).limit(REVIEWS_SHOWN),
  ]);
  if (prefs?.profile_visibility === "private") return null;

  const reviewerIds = [...new Set((reviewRows ?? []).map((row) => row.reviewer_id as string))];
  const { data: reviewers } = reviewerIds.length ? await service.from("profiles").select("id, display_name, full_name").in("id", reviewerIds) : { data: [] };
  const firstName = (id: string) => {
    const reviewer = (reviewers ?? []).find((item) => item.id === id);
    return (reviewer?.display_name || reviewer?.full_name || "A member").split(" ")[0];
  };

  const rows = (listings ?? []) as unknown as LiveListing[];
  const name = profile.display_name || profile.full_name || profile.username;
  return {
    id: profile.id,
    name,
    username: profile.username,
    initials: initialsFor(name),
    avatarUrl: profile.avatar_url ?? null,
    bannerUrl: profile.banner_url ?? null,
    headline: profile.headline ?? "",
    location: profile.location ?? "",
    bio: profile.bio ?? "",
    joinedAt: profile.created_at,
    links: readLinks(profile.links),
    portfolio: readPortfolio(profile.portfolio),
    teaches: rows
      .filter((row) => row.type === "teach")
      .map((row) => ({ name: row.skills?.name ?? "Skill", level: row.experience_level, category: row.skills?.category ?? "", description: row.description ?? "", years: row.years_experience ?? null })),
    learns: rows.filter((row) => row.type === "learn").map((row) => row.skills?.name ?? "Skill"),
    stats: { sessions: profile.total_swap_sessions ?? 0, rating: Number(profile.avg_swap_rating ?? 0), reviews: count ?? 0, trust: Number(profile.trust_score ?? 0) },
    reviews: (reviewRows ?? []).filter((row) => row.body).map((row) => ({ stars: row.stars, body: row.body ?? "", by: firstName(row.reviewer_id), at: row.created_at })),
  };
});
