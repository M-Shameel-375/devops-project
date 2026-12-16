import { createAdminClient } from "@/lib/supabase/admin";
import { chatStates, conversationFor, otherParty, type ConversationRow } from "@/modules/peer-to-peer/server/conversations";
import { loadPeople } from "@/modules/peer-to-peer/server/matching";
import { skillNames } from "@/modules/peer-to-peer/server/swap-requests";
import { JOIN_EARLY_MS, JOIN_LATE_MS, type CallSession, type SessionItem, type SessionPartner, type SessionPerson, type SessionStatus, type SessionsPayload } from "@/shared/video-call/types";
import type { PersonSummary } from "@/shared/people/types";


const SESSIONS_SHOWN = 300;

interface MeetingRow {
  id: string;
  swap_request_id: string;
  proposed_by: string;
  teacher_id: string;
  topic: string;
  starts_at: string;
  minutes: number;
  note: string | null;
  status: SessionStatus;
}

interface SwapRow {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: string;
  sender_teach_skill_id: string;
  sender_learn_skill_id: string;
  paused_at?: string | null;
}

const MEETING_COLUMNS = "id, swap_request_id, proposed_by, teacher_id, topic, starts_at, minutes, note, status";
const CONVERSATION_COLUMNS = "id, user_a_id, user_b_id, swap_request_id, locked_at, lock_reason, created_at, last_message_at";

const toPerson = (person: PersonSummary): SessionPerson => ({
  id: person.id,
  name: person.name,
  username: person.username,
  initials: person.initials,
  avatarUrl: person.avatarUrl,
  headline: person.headline,
  online: person.online,
});

/** Every session in this person's swaps, and the open swaps they can schedule in. */
export async function loadSessions(userId: string): Promise<SessionsPayload> {
  const service = createAdminClient();
  const { data: swapRows, error } = await service
    .from("swap_requests")
    .select("id, sender_id, receiver_id, status, sender_teach_skill_id, sender_learn_skill_id, paused_at")
    .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
    .in("status", ["accepted", "cancelled"]);
  if (error) throw error;

  const swaps = (swapRows ?? []) as SwapRow[];
  if (swaps.length === 0) return { sessions: [], partners: [] };
  const swapIds = swaps.map((swap) => swap.id);

  const [{ data: meetingRows }, { data: goalRows }, { data: conversationRows }] = await Promise.all([
    service.from("swap_meetings").select(MEETING_COLUMNS).in("swap_request_id", swapIds).order("starts_at", { ascending: false }).limit(SESSIONS_SHOWN),
    service.from("swap_goals").select("id, swap_request_id, teacher_id, title, done_at").in("swap_request_id", swapIds).order("created_at"),
    // One chat per person, shared by every swap with them.
    service.from("chat_conversations").select(CONVERSATION_COLUMNS).or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`),
  ]);

  const conversations = (conversationRows ?? []) as ConversationRow[];
  const otherIds = [...new Set(swaps.map((swap) => (swap.sender_id === userId ? swap.receiver_id : swap.sender_id)))];
  const [people, states, names] = await Promise.all([
    loadPeople(service, otherIds),
    chatStates(service, conversations, userId),
    skillNames(service, swaps.flatMap((swap) => [swap.sender_teach_skill_id, swap.sender_learn_skill_id])),
  ]);

  const swapById = new Map(swaps.map((swap) => [swap.id, swap]));
  const chatWith = new Map(conversations.map((conversation) => [otherParty(conversation, userId), conversation]));
  const conversationBySwap = new Map(swaps.map((swap) => [swap.id, chatWith.get(swap.sender_id === userId ? swap.receiver_id : swap.sender_id)]));
  const goals = (goalRows ?? []) as { id: string; swap_request_id: string; teacher_id: string; title: string; done_at: string | null }[];

  const sessions = ((meetingRows ?? []) as MeetingRow[]).flatMap((meeting): SessionItem[] => {
    const swap = swapById.get(meeting.swap_request_id);
    const conversation = conversationBySwap.get(meeting.swap_request_id);
    const partner = swap ? people.get(swap.sender_id === userId ? swap.receiver_id : swap.sender_id) : undefined;
    if (!swap || !conversation || !partner) return [];

    return [{
      id: meeting.id,
      conversationId: conversation.id,
      swapRequestId: swap.id,
      topic: meeting.topic,
      partner: toPerson(partner),
      startsAt: meeting.starts_at,
      minutes: meeting.minutes,
      youTeach: meeting.teacher_id === userId,
      status: meeting.status,
      proposedByMe: meeting.proposed_by === userId,
      // The goals of whoever is teaching in this session.
      goals: goals.filter((goal) => goal.swap_request_id === swap.id && goal.teacher_id === meeting.teacher_id).map((goal) => ({ id: goal.id, title: goal.title, done: Boolean(goal.done_at) })),
      note: meeting.note ?? "",
      open: states.get(conversation.id) === "open" && swap.status === "accepted",
    }];
  });

  // Every running skill swap you can schedule in, newest first.
  const partners = swaps.flatMap((swap): SessionPartner[] => {
    const conversation = conversationBySwap.get(swap.id);
    const partner = people.get(swap.sender_id === userId ? swap.receiver_id : swap.sender_id);
    if (swap.status !== "accepted" || !conversation || !partner || states.get(conversation.id) !== "open") return [];
    const sent = swap.sender_id === userId;
    return [{
      conversationId: conversation.id,
      swapRequestId: swap.id,
      paused: Boolean(swap.paused_at),
      person: toPerson(partner),
      youTeach: names.get(sent ? swap.sender_teach_skill_id : swap.sender_learn_skill_id) ?? null,
      youLearn: names.get(sent ? swap.sender_learn_skill_id : swap.sender_teach_skill_id) ?? null,
    }];
  });

  return { sessions, partners };
}

export type CallRefusal = { status: number; error: string };

/**
 * Who may join which call. A call key is a session id, or "chat-<conversation id>" for a call
 * started from the swap chat. Both people of a swap always meet in the same room.
 */
export async function callContext(key: string, userId: string): Promise<{ session: CallSession; roomKey: string } | CallRefusal> {
  const service = createAdminClient();
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const notFound = { status: 404, error: "This call wasn't found." };

  let meeting: MeetingRow | null = null;
  let conversation: ConversationRow | null = null;

  if (key.startsWith("chat-")) {
    const conversationId = key.slice(5);
    if (!uuid.test(conversationId)) return notFound;
    conversation = await conversationFor(service, conversationId, userId);
  } else {
    if (!uuid.test(key)) return notFound;
    const { data } = await service.from("swap_meetings").select(MEETING_COLUMNS).eq("id", key).maybeSingle();
    meeting = (data as MeetingRow | null) ?? null;
    if (!meeting) return notFound;
    const { data: swap } = await service.from("swap_requests").select("sender_id, receiver_id").eq("id", meeting.swap_request_id).maybeSingle();
    const { data: found } = swap
      ? await service.from("chat_conversations").select(CONVERSATION_COLUMNS).or(`and(user_a_id.eq.${swap.sender_id},user_b_id.eq.${swap.receiver_id}),and(user_a_id.eq.${swap.receiver_id},user_b_id.eq.${swap.sender_id})`).limit(1).maybeSingle()
      : { data: null };
    const row = (found as ConversationRow | null) ?? null;
    // Only the two people in this swap can open its call.
    conversation = row && (row.user_a_id === userId || row.user_b_id === userId) ? row : null;
  }

  if (!conversation?.swap_request_id) return notFound;

  const state = (await chatStates(service, [conversation], userId)).get(conversation.id);
  if (state !== "open") return { status: 403, error: "This swap is closed, so calls are off." };

  if (meeting) {
    if (meeting.status !== "confirmed") return { status: 409, error: meeting.status === "proposed" ? "This session hasn't been confirmed yet." : "This session isn't on any more." };
    const start = Date.parse(meeting.starts_at);
    const end = start + meeting.minutes * 60_000;
    if (Date.now() < start - JOIN_EARLY_MS) return { status: 409, error: "It's too early. You can join 10 minutes before the start." };
    if (Date.now() > end + JOIN_LATE_MS) return { status: 409, error: "This session has finished." };
  }

  const otherId = otherParty(conversation, userId);
  // A session's goals come from its own swap; a chat call shows the chat's running swap.
  const swapId = meeting?.swap_request_id ?? conversation.swap_request_id;
  const [people, { data: goalRows }] = await Promise.all([
    loadPeople(service, [otherId]),
    service.from("swap_goals").select("id, teacher_id, title, done_at").eq("swap_request_id", swapId).order("created_at"),
  ]);
  const partner = people.get(otherId);
  if (!partner) return notFound;

  const goals = ((goalRows ?? []) as { id: string; teacher_id: string; title: string; done_at: string | null }[])
    .filter((goal) => !meeting || goal.teacher_id === meeting.teacher_id)
    .map((goal) => ({ id: goal.id, title: goal.title, done: Boolean(goal.done_at) }));

  return {
    // One call room per pair of people, whichever of their swaps the call is for.
    roomKey: `chat:${conversation.id}`,
    session: {
      kind: meeting ? "meeting" : "chat",
      meetingId: meeting?.id ?? null,
      conversationId: conversation.id,
      topic: meeting?.topic ?? `Swap call with ${partner.name.split(" ")[0]}`,
      partner: toPerson(partner),
      startsAt: meeting?.starts_at ?? null,
      minutes: meeting?.minutes ?? null,
      youTeach: meeting ? meeting.teacher_id === userId : null,
      status: meeting?.status ?? null,
      goals,
      note: meeting?.note ?? "",
    },
  };
}
