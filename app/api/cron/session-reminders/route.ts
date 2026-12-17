import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { loadMeetings, replyReminder, startReminders } from "@/modules/peer-to-peer/server/swap-mail";
import { mailMembers } from "@/shared/email/member-mail";
import { withHttpMetrics } from "@/lib/http-metrics";

const MINUTE = 60_000;
/** A proposal with no answer for this long gets one reminder. */
const REPLY_AFTER_MS = 60 * MINUTE;
/** "Starting soon" goes out when a session starts within this window. The job runs every 5 minutes. */
const START_WINDOW_MS = 12 * MINUTE;
/** Only sessions booked at least this far ahead get "starting soon"; a session booked minutes ago doesn't need one. */
const BOOKED_AHEAD_MS = 60 * MINUTE;

/**
 * Sends session reminder emails. A scheduler calls it every 5 minutes with the CRON_SECRET.
 * Each reminder is claimed (marked sent) before it goes out, so overlapping runs never send twice.
 */
async function __httpMetrics_GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  }

  const service = createAdminClient();
  const now = Date.now();
  const stamp = new Date(now).toISOString();

  try {
    const [replyClaim, startCandidates] = await Promise.all([
      service
        .from("swap_meetings")
        .update({ reply_reminder_sent_at: stamp })
        .eq("status", "proposed")
        .is("reply_reminder_sent_at", null)
        .lte("created_at", new Date(now - REPLY_AFTER_MS).toISOString())
        .gt("starts_at", stamp)
        .select("id"),
      service
        .from("swap_meetings")
        .select("id, starts_at, responded_at")
        .eq("status", "confirmed")
        .is("start_reminder_sent_at", null)
        .gt("starts_at", stamp)
        .lte("starts_at", new Date(now + START_WINDOW_MS).toISOString()),
    ]);
    if (replyClaim.error) throw replyClaim.error;
    if (startCandidates.error) throw startCandidates.error;

    const bookedAhead = (startCandidates.data ?? []).filter((row) => row.responded_at && Date.parse(row.starts_at) - Date.parse(row.responded_at) >= BOOKED_AHEAD_MS).map((row) => row.id as string);
    const { data: startClaim, error: startError } = bookedAhead.length
      ? await service.from("swap_meetings").update({ start_reminder_sent_at: stamp }).in("id", bookedAhead).is("start_reminder_sent_at", null).select("id")
      : { data: [], error: null };
    if (startError) throw startError;

    const replyIds = (replyClaim.data ?? []).map((row) => row.id as string);
    const startIds = (startClaim ?? []).map((row) => row.id as string);
    const meetings = await loadMeetings(service, [...replyIds, ...startIds]);
    const mails = meetings.flatMap((meeting) => (replyIds.includes(meeting.id) ? [replyReminder(meeting)] : startReminders(meeting)));
    const sent = await mailMembers(mails);

    return NextResponse.json({ replyReminders: replyIds.length, startReminders: startIds.length, emailsSent: sent });
  } catch (error) {
    console.error("Session reminders failed.", error);
    return NextResponse.json({ error: "Reminders failed. Check that the email reminder SQL has been run." }, { status: 500 });
  }
}

export const GET = withHttpMetrics("GET", "/api/cron/session-reminders", __httpMetrics_GET);
