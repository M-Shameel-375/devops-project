import { createAdminClient } from "@/lib/supabase/admin";

type Service = ReturnType<typeof createAdminClient>;

/**
 * The Trust Score, 0 to 100. Every part is something a member can see and improve.
 * The weights are here so the team can tune them in one place.
 */
export const TRUST_WEIGHTS = {
  /** How partners rate you. A few reviews can't swing it: it starts from a neutral 3.5 stars. */
  reviews: 35,
  /** How much you've actually done. Grows fast at first, then levels off. */
  sessions: 25,
  /** Whether booked sessions end up completed. */
  reliability: 15,
  /** A complete, verified profile. */
  profile: 15,
  /** Time on the platform, up to six months. */
  tenure: 10,
} as const;

/** Each report an admin upheld takes this much off, up to the cap. */
export const REPORT_PENALTY = 10;
export const REPORT_PENALTY_CAP = 30;

const PRIOR_REVIEWS = 3;
const PRIOR_STARS = 3.5;
/** About 63% of the sessions part at 8 completed sessions, about 92% at 20. */
const SESSION_SCALE = 8;
const TENURE_DAYS = 180;
/** A confirmed session this long past its end, and not marked complete, counts against reliability. */
const OVERDUE_MS = 24 * 60 * 60 * 1000;

export interface TrustBreakdown {
  score: number;
  parts: { key: keyof typeof TRUST_WEIGHTS; value: number }[];
  penalty: number;
  /** Points an admin added or took off by hand, with a reason in the history. */
  adjustment: number;
}

/** The most an admin can move a score by hand, either way. */
export const TRUST_ADJUSTMENT_LIMIT = 30;

/** Works out a member's Trust Score from their reviews, sessions, profile, age and reports. */
export async function computeTrust(service: Service, userId: string): Promise<TrustBreakdown | null> {
  const [{ data: profile }, { data: reviews }, { data: swaps }, { count: upheld }] = await Promise.all([
    service.from("profiles").select("display_name, full_name, avatar_url, headline, bio, location, is_email_verified, is_banned, created_at, trust_adjustment").eq("id", userId).maybeSingle(),
    service.from("swap_reviews").select("stars").eq("reviewee_id", userId),
    service.from("swap_requests").select("id").or(`sender_id.eq.${userId},receiver_id.eq.${userId}`),
    service.from("reports").select("id", { count: "exact", head: true }).eq("reported_user_id", userId).eq("status", "resolved"),
  ]);
  if (!profile) return null;
  if (profile.is_banned) return { score: 0, parts: [], penalty: 0, adjustment: 0 };

  const swapIds = (swaps ?? []).map((swap) => swap.id as string);
  const { data: meetings } = swapIds.length
    ? await service.from("swap_meetings").select("status, starts_at, minutes").in("swap_request_id", swapIds)
    : { data: [] as { status: string; starts_at: string; minutes: number }[] };

  const stars = (reviews ?? []).map((row) => Number(row.stars));
  const bayesian = (stars.reduce((sum, value) => sum + value, 0) + PRIOR_REVIEWS * PRIOR_STARS) / (stars.length + PRIOR_REVIEWS);
  const reviewPart = (bayesian - 1) / 4;

  const completed = (meetings ?? []).filter((meeting) => meeting.status === "completed").length;
  const overdue = (meetings ?? []).filter((meeting) => meeting.status === "confirmed" && Date.parse(meeting.starts_at) + meeting.minutes * 60_000 + OVERDUE_MS < Date.now()).length;
  const sessionPart = 1 - Math.exp(-completed / SESSION_SCALE);
  const reliabilityPart = completed + overdue ? completed / (completed + overdue) : 0.5;

  const profileChecks = [
    Boolean(profile.display_name || profile.full_name),
    Boolean(profile.avatar_url),
    Boolean(profile.headline),
    (profile.bio ?? "").trim().length >= 20,
    Boolean(profile.location),
    profile.is_email_verified !== false,
  ];
  const profilePart = profileChecks.filter(Boolean).length / profileChecks.length;
  const tenurePart = Math.min(1, (Date.now() - Date.parse(profile.created_at)) / (TENURE_DAYS * 86_400_000));

  const parts: TrustBreakdown["parts"] = [
    { key: "reviews", value: reviewPart },
    { key: "sessions", value: sessionPart },
    { key: "reliability", value: reliabilityPart },
    { key: "profile", value: profilePart },
    { key: "tenure", value: tenurePart },
  ];
  const penalty = Math.min(REPORT_PENALTY_CAP, (upheld ?? 0) * REPORT_PENALTY);
  const adjustment = Number(profile.trust_adjustment ?? 0) || 0;
  const raw = parts.reduce((sum, part) => sum + part.value * TRUST_WEIGHTS[part.key], 0) - penalty + adjustment;
  return { score: Math.max(0, Math.min(100, Math.round(raw))), parts, penalty, adjustment };
}

/** Recalculates and saves the score, and keeps a history row whenever it changes. */
export async function refreshTrust(service: Service, userId: string, source: string, reason = "Recalculated") {
  try {
    const [result, { data: current }] = await Promise.all([computeTrust(service, userId), service.from("profiles").select("trust_score").eq("id", userId).maybeSingle()]);
    if (!result) return;
    const old = Number(current?.trust_score ?? 0);
    if (old === result.score) return;
    await service.from("profiles").update({ trust_score: result.score }).eq("id", userId);
    await service.from("trust_score_history").insert({ user_id: userId, old_score: old, new_score: result.score, source, reason });
  } catch (error) {
    // The score is a nice-to-have on the request that triggered it; it never fails that request.
    console.error("Failed to refresh Trust Score.", error instanceof Error ? error.message : error);
  }
}
