import { chatStates, conversationFor, otherParty } from "@/modules/peer-to-peer/server/conversations";
import { createAdminClient } from "@/lib/supabase/admin";
import { refreshTrust } from "@/shared/trust/trust-score";
import { loadTracks } from "./swap-tracks";
import type { MeetingStatus, RoomGoal, RoomMeeting, RoomReview, SwapRoomData } from "@/modules/peer-to-peer/lib/swap-room";

type Service = ReturnType<typeof createAdminClient>;

export interface RoomAccess {
  service: Service;
  conversationId: string;
  swapRequestId: string;
  userId: string;
  otherId: string;
  /** False when this swap ended, the chat is paused, or someone blocked the other. */
  open: boolean;
  /** This swap is paused: no new sessions until it's resumed. */
  paused: boolean;
}

/**
 * Checks that this person is in the chat, and picks which of the pair's swaps to work on.
 * Without a choice it's the chat's running swap.
 */
export async function roomAccess(conversationId: string, userId: string, swapId?: string | null): Promise<RoomAccess | null> {
  const service = createAdminClient();
  const conversation = await conversationFor(service, conversationId, userId);
  if (!conversation?.swap_request_id) return null;
  const otherId = otherParty(conversation, userId);

  const chosen = swapId || conversation.swap_request_id;
  const { data: swap } = await service.from("swap_requests").select("id, sender_id, receiver_id, status, paused_at").eq("id", chosen).maybeSingle();
  if (!swap || ![swap.sender_id, swap.receiver_id].includes(userId) || ![swap.sender_id, swap.receiver_id].includes(otherId)) return null;

  const state = (await chatStates(service, [conversation], userId)).get(conversation.id);
  return {
    service,
    conversationId: conversation.id,
    swapRequestId: swap.id,
    userId,
    otherId,
    open: state === "open" && swap.status === "accepted",
    paused: Boolean(swap.paused_at),
  };
}

interface GoalRow { id: string; teacher_id: string; title: string; done_at: string | null; created_at: string }
interface MeetingRow { id: string; proposed_by: string; teacher_id: string; topic: string; starts_at: string; minutes: number; note: string | null; status: MeetingStatus }
interface ReviewRow { reviewer_id: string; stars: number; body: string | null; updated_at: string }

export async function loadRoom(access: RoomAccess): Promise<SwapRoomData> {
  const { service, swapRequestId, userId } = access;
  const [goals, meetings, reviews] = await Promise.all([
    service.from("swap_goals").select("id, teacher_id, title, done_at, created_at").eq("swap_request_id", swapRequestId).order("created_at"),
    service.from("swap_meetings").select("id, proposed_by, teacher_id, topic, starts_at, minutes, note, status").eq("swap_request_id", swapRequestId).order("starts_at"),
    service.from("swap_reviews").select("reviewer_id, stars, body, updated_at").eq("swap_request_id", swapRequestId),
  ]);

  const error = goals.error ?? meetings.error ?? reviews.error;
  if (error) throw error;

  const side = (id: string) => (id === userId ? "me" : "them") as RoomGoal["teacher"];
  const toReview = (row?: ReviewRow): RoomReview | null => (row ? { stars: row.stars, body: row.body, updatedAt: row.updated_at } : null);
  const reviewRows = (reviews.data ?? []) as ReviewRow[];
  const myReview = toReview(reviewRows.find((row) => row.reviewer_id === userId));
  const meetingRows = (meetings.data ?? []) as MeetingRow[];

  return {
    swapRequestId,
    goals: ((goals.data ?? []) as GoalRow[]).map((row) => ({ id: row.id, teacher: side(row.teacher_id), title: row.title, done: Boolean(row.done_at), createdAt: row.created_at })),
    meetings: meetingRows.map((row): RoomMeeting => ({
      id: row.id,
      topic: row.topic,
      startsAt: row.starts_at,
      minutes: row.minutes,
      note: row.note,
      status: row.status,
      teacher: side(row.teacher_id),
      proposedByMe: row.proposed_by === userId,
    })),
    myReview,
    theirReview: myReview ? toReview(reviewRows.find((row) => row.reviewer_id !== userId)) : null,
    completedSessions: meetingRows.filter((row) => row.status === "completed").length,
    tracks: await loadTracks(service, access.userId, access.otherId),
  };
}

/** A short line in the chat, so both people see what changed in the plan. */
export async function postSystemMessage(access: RoomAccess, content: string) {
  const { data } = await access.service
    .from("chat_messages")
    .insert({ conversation_id: access.conversationId, sender_id: access.userId, message_type: "system", content, is_ai: false, is_flagged: false })
    .select("created_at")
    .single();
  if (data) await access.service.from("chat_conversations").update({ last_message_at: data.created_at }).eq("id", access.conversationId);
}

export async function displayName(service: Service, userId: string) {
  const { data } = await service.from("profiles").select("display_name, full_name").eq("id", userId).maybeSingle();
  return data?.display_name || data?.full_name || "Your swap partner";
}

/** Keeps the profile numbers in step with completed sessions and reviews. */
export async function refreshProfileStats(service: Service, userIds: string[]) {
  await Promise.all(
    userIds.map(async (userId) => {
      const [{ data: swaps }, { data: reviews }] = await Promise.all([
        service.from("swap_requests").select("id").or(`sender_id.eq.${userId},receiver_id.eq.${userId}`),
        service.from("swap_reviews").select("stars").eq("reviewee_id", userId),
      ]);

      const ids = (swaps ?? []).map((swap) => swap.id);
      const { count } = ids.length
        ? await service.from("swap_meetings").select("id", { count: "exact", head: true }).in("swap_request_id", ids).eq("status", "completed")
        : { count: 0 };
      const stars = (reviews ?? []).map((row) => row.stars);

      await service
        .from("profiles")
        .update({ total_swap_sessions: count ?? 0, avg_swap_rating: stars.length ? Math.round((stars.reduce((sum, value) => sum + value, 0) / stars.length) * 10) / 10 : 0 })
        .eq("id", userId);
      // Sessions and reviews feed the Trust Score, so it's recalculated with them.
      await refreshTrust(service, userId, "swap");
    }),
  );
}
