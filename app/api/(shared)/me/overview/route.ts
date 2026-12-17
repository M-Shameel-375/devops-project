import { after, NextResponse } from "next/server";

import { loadListings } from "@/modules/peer-to-peer/server/skills";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";
import { refreshTrust } from "@/shared/trust/trust-score";
import { withHttpMetrics } from "@/lib/http-metrics";

const WEEKS = 8;
const DAY_MS = 86_400_000;
const UPCOMING_SHOWN = 3;
const MESSAGES_COUNTED = 5000;

/** Monday 00:00 UTC of the week a date falls in. */
function weekStart(value: Date) {
  const day = (value.getUTCDay() + 6) % 7;
  return Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate() - day);
}

interface MeetingRow {
  id: string;
  swap_request_id: string;
  teacher_id: string;
  topic: string;
  starts_at: string;
  minutes: number;
  status: string;
  completed_at: string | null;
}

async function __httpMetrics_GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const service = createAdminClient();
  // Keeps the score current for things that change with time, like account age and overdue sessions.
  after(() => refreshTrust(service, user.id, "dashboard"));
  const firstWeek = weekStart(new Date()) - (WEEKS - 1) * 7 * DAY_MS;

  try {
    const [listings, profile, swapsResult, messagesResult, reviewsResult] = await Promise.all([
      loadListings(user.id),
      service.from("profiles").select("avatar_url, headline, bio, trust_score, avg_swap_rating, total_swap_sessions, is_email_verified").eq("id", user.id).maybeSingle(),
      service.from("swap_requests").select("id, status, sender_id, receiver_id").or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`),
      service.from("chat_messages").select("created_at").eq("sender_id", user.id).neq("message_type", "system").gte("created_at", new Date(firstWeek).toISOString()).limit(MESSAGES_COUNTED),
      service.from("swap_reviews").select("id", { count: "exact", head: true }).eq("reviewee_id", user.id),
    ]);

    const swaps = (swapsResult.data ?? []) as { id: string; status: string; sender_id: string; receiver_id: string }[];
    const swapIds = swaps.map((swap) => swap.id);
    const activeIds = swaps.filter((swap) => swap.status === "accepted").map((swap) => swap.id);

    const [meetingsResult, goalsResult] = await Promise.all([
      swapIds.length ? service.from("swap_meetings").select("id, swap_request_id, teacher_id, topic, starts_at, minutes, status, completed_at").in("swap_request_id", swapIds) : Promise.resolve({ data: [] }),
      activeIds.length ? service.from("swap_goals").select("done_at").in("swap_request_id", activeIds) : Promise.resolve({ data: [] }),
    ]);
    const meetings = (meetingsResult.data ?? []) as MeetingRow[];
    const goals = (goalsResult.data ?? []) as { done_at: string | null }[];

    // Activity per week: completed sessions and messages you sent.
    const weeks = Array.from({ length: WEEKS }, (_, index) => ({ start: new Date(firstWeek + index * 7 * DAY_MS).toISOString(), sessions: 0, messages: 0 }));
    const bucket = (value: string) => Math.floor((weekStart(new Date(value)) - firstWeek) / (7 * DAY_MS));
    const completed = meetings.filter((meeting) => meeting.status === "completed");
    for (const meeting of completed) {
      const index = bucket(meeting.completed_at ?? meeting.starts_at);
      if (index >= 0 && index < WEEKS) weeks[index].sessions += 1;
    }
    for (const row of (messagesResult.data ?? []) as { created_at: string }[]) {
      const index = bucket(row.created_at);
      if (index >= 0 && index < WEEKS) weeks[index].messages += 1;
    }

    // Who taught whom, in minutes, across completed sessions.
    const taughtMinutes = completed.filter((meeting) => meeting.teacher_id === user.id).reduce((sum, meeting) => sum + meeting.minutes, 0);
    const learnedMinutes = completed.filter((meeting) => meeting.teacher_id !== user.id).reduce((sum, meeting) => sum + meeting.minutes, 0);

    // The next confirmed sessions, with the partner's name.
    const now = Date.now();
    const upcoming = meetings
      .filter((meeting) => meeting.status === "confirmed" && Date.parse(meeting.starts_at) + meeting.minutes * 60_000 > now)
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    const partnerOf = new Map(swaps.map((swap) => [swap.id, swap.sender_id === user.id ? swap.receiver_id : swap.sender_id]));
    const partnerIds = [...new Set(upcoming.slice(0, UPCOMING_SHOWN).map((meeting) => partnerOf.get(meeting.swap_request_id)).filter(Boolean) as string[])];
    const { data: partners } = partnerIds.length ? await service.from("profiles").select("id, display_name, full_name").in("id", partnerIds) : { data: [] };
    const nameOf = new Map(((partners ?? []) as { id: string; display_name: string | null; full_name: string | null }[]).map((row) => [row.id, row.display_name || row.full_name || "Your partner"]));

    const teaching = listings.filter((item) => item.type === "teach");
    const learning = listings.filter((item) => item.type === "learn");

    return NextResponse.json(
      {
        checklist: {
          // Signing in already requires a confirmed email.
          emailVerified: profile.data?.is_email_verified !== false,
          hasPhoto: Boolean(profile.data?.avatar_url),
          hasAbout: Boolean(profile.data?.headline || profile.data?.bio),
          hasTeachSkill: teaching.length > 0,
          hasLearnSkill: learning.length > 0 || teaching.some((item) => item.exchange.length > 0 || item.openToAny),
          hasAvailability: listings.some((item) => item.availability.length > 0),
        },
        totals: {
          teaching: teaching.length,
          learning: learning.length,
          demand: teaching.reduce((sum, item) => sum + item.stats.demand, 0),
          pendingRequests: swaps.filter((swap) => swap.status === "pending" && swap.receiver_id === user.id).length,
          sentRequests: swaps.filter((swap) => swap.status === "pending" && swap.sender_id === user.id).length,
          activeSwaps: activeIds.length,
          upcomingSessions: upcoming.length,
          completedSessions: completed.length,
          trust: Number(profile.data?.trust_score ?? 0),
          rating: Number(profile.data?.avg_swap_rating ?? 0),
          reviews: reviewsResult.count ?? 0,
          goalsDone: goals.filter((goal) => goal.done_at).length,
          goalsTotal: goals.length,
          taughtMinutes,
          learnedMinutes,
        },
        weeks,
        upcoming: upcoming.slice(0, UPCOMING_SHOWN).map((meeting) => ({
          id: meeting.id,
          topic: meeting.topic,
          startsAt: meeting.starts_at,
          minutes: meeting.minutes,
          youTeach: meeting.teacher_id === user.id,
          partner: nameOf.get(partnerOf.get(meeting.swap_request_id) ?? "") ?? "Your partner",
        })),
        listings: listings.slice(0, 5),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Failed to load dashboard.", error);
    return NextResponse.json({ error: "Unable to load your dashboard." }, { status: 500 });
  }
}

export const GET = withHttpMetrics("GET", "/api/me/overview", __httpMetrics_GET);
