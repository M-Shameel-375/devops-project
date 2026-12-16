import { createAdminClient } from "@/lib/supabase/admin";
import { formatForRecipient, mailMembers, type MemberMail } from "@/shared/email/member-mail";
import { appUrl } from "@/shared/email/send-email";
import { chatForPair } from "./swap-tracks";

/**
 * Email for the swap and session moments that matter: a new request, an accepted swap,
 * session proposals and answers, and reminders. In-app notifications still go out as before;
 * these add a mail for the ones people shouldn't miss.
 */

type Service = ReturnType<typeof createAdminClient>;

interface MeetingInfo {
  id: string;
  topic: string;
  startsAt: string;
  minutes: number;
  note: string | null;
  proposedBy: string;
  teacherId: string;
  people: [string, string];
  names: Map<string, string>;
  chatUrl: string;
}

const firstName = (name: string) => name.split(" ")[0];

async function namesFor(service: Service, ids: string[]) {
  const { data } = await service.from("profiles").select("id, display_name, full_name, username").in("id", ids);
  return new Map((data ?? []).map((row) => [row.id as string, (row.display_name || row.full_name || row.username || "Your partner") as string]));
}

/** A session with both people, their names and the chat it belongs to. */
export async function loadMeetings(service: Service, ids: string[]): Promise<MeetingInfo[]> {
  if (!ids.length) return [];
  const { data: meetings } = await service.from("swap_meetings").select("id, swap_request_id, proposed_by, teacher_id, topic, starts_at, minutes, note").in("id", ids);
  const swapIds = [...new Set((meetings ?? []).map((row) => row.swap_request_id as string))];
  if (!swapIds.length) return [];
  const { data: swaps } = await service.from("swap_requests").select("id, sender_id, receiver_id").in("id", swapIds);
  // Every swap between two people shares their one chat.
  const chats = new Map(await Promise.all((swaps ?? []).map(async (row) => [row.id as string, (await chatForPair(service, row.sender_id, row.receiver_id))?.id ?? null] as const)));
  const people = new Set((swaps ?? []).flatMap((row) => [row.sender_id as string, row.receiver_id as string]));
  const names = await namesFor(service, [...people]);

  return (meetings ?? []).flatMap((row) => {
    const swap = (swaps ?? []).find((item) => item.id === row.swap_request_id);
    if (!swap) return [];
    const chat = chats.get(row.swap_request_id as string);
    return [{
      id: row.id as string,
      topic: row.topic as string,
      startsAt: row.starts_at as string,
      minutes: row.minutes as number,
      note: row.note as string | null,
      proposedBy: row.proposed_by as string,
      teacherId: row.teacher_id as string,
      people: [swap.sender_id as string, swap.receiver_id as string],
      names,
      chatUrl: appUrl(chat ? `/messages?room=${chat}` : "/sessions"),
    }];
  });
}

const otherOf = (meeting: MeetingInfo, userId: string) => (meeting.people[0] === userId ? meeting.people[1] : meeting.people[0]);

/** A Google Calendar link with the session filled in. */
function calendarLink(meeting: MeetingInfo, partner: string) {
  const stamp = (time: number) => new Date(time).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const start = Date.parse(meeting.startsAt);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Skill-Verse: ${meeting.topic} with ${partner}`,
    dates: `${stamp(start)}/${stamp(start + meeting.minutes * 60_000)}`,
    details: `Join from the chat: ${meeting.chatUrl}`,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** The rows every session mail shows, in the reader's own time zone. */
function sessionDetails(meeting: MeetingInfo, userId: string, timezone: string): [string, string][] {
  const partner = meeting.names.get(otherOf(meeting, userId)) ?? "Your partner";
  return [
    ["Topic", meeting.topic],
    ["With", partner],
    ["Who teaches", meeting.teacherId === userId ? "You" : firstName(partner)],
    ["When", formatForRecipient(meeting.startsAt, timezone)],
    ["Length", `${meeting.minutes} minutes`],
    ...(meeting.note ? [["Note", meeting.note] as [string, string]] : []),
  ];
}

/** To the partner: a session was proposed and needs an answer. */
export async function mailSessionProposed(meetingId: string) {
  const service = createAdminClient();
  const [meeting] = await loadMeetings(service, [meetingId]);
  if (!meeting) return;
  const to = otherOf(meeting, meeting.proposedBy);
  const from = firstName(meeting.names.get(meeting.proposedBy) ?? "Your partner");
  await mailMembers([{
    userId: to,
    kind: "activity",
    subject: `${from} proposed a session: ${meeting.topic}`,
    content: (person) => ({
      preview: `Accept or decline ${from}'s proposed time.`,
      heading: `${from} proposed a session`,
      paragraphs: [`Hi ${person.firstName}, ${from} would like to meet. Accept the time if it works, or decline and suggest another.`],
      details: sessionDetails(meeting, to, person.timezone),
      button: { label: "Answer in the chat", url: meeting.chatUrl },
    }),
  }]);
}

/** To both people: the session is confirmed, with a calendar link. */
export async function mailSessionConfirmed(meetingId: string) {
  const service = createAdminClient();
  const [meeting] = await loadMeetings(service, [meetingId]);
  if (!meeting) return;
  await mailMembers(
    meeting.people.map((userId): MemberMail => {
      const partner = meeting.names.get(otherOf(meeting, userId)) ?? "your partner";
      return {
        userId,
        kind: "activity",
        subject: `Confirmed: ${meeting.topic} with ${firstName(partner)}`,
        content: (person) => ({
          preview: `You're both in. ${formatForRecipient(meeting.startsAt, person.timezone)}.`,
          heading: "Your session is confirmed",
          paragraphs: [`Hi ${person.firstName}, you and ${firstName(partner)} both agreed on this time. Join the call from the chat a few minutes early. We'll remind you before it starts.`],
          details: sessionDetails(meeting, userId, person.timezone),
          button: { label: "Open the chat", url: meeting.chatUrl },
          secondary: { label: "Add to Google Calendar", url: calendarLink(meeting, partner) },
        }),
      };
    }),
  );
}

/** To the partner: a session was declined or cancelled. */
export async function mailSessionChanged(meetingId: string, actorId: string, change: "declined" | "cancelled") {
  const service = createAdminClient();
  const [meeting] = await loadMeetings(service, [meetingId]);
  if (!meeting) return;
  const to = otherOf(meeting, actorId);
  const who = firstName(meeting.names.get(actorId) ?? "Your partner");
  await mailMembers([{
    userId: to,
    kind: "activity",
    subject: `${who} ${change} the session: ${meeting.topic}`,
    content: (person) => ({
      preview: `Pick another time in the chat.`,
      heading: `Session ${change}`,
      paragraphs: [`Hi ${person.firstName}, ${who} ${change} this session. You can suggest another time in the chat.`],
      details: sessionDetails(meeting, to, person.timezone),
      button: { label: "Open the chat", url: meeting.chatUrl },
    }),
  }]);
}

/** To the person who hasn't answered a proposal for a while. */
export function replyReminder(meeting: MeetingInfo): MemberMail {
  const to = otherOf(meeting, meeting.proposedBy);
  const from = firstName(meeting.names.get(meeting.proposedBy) ?? "Your partner");
  return {
    userId: to,
    kind: "activity",
    subject: `Reminder: ${from} is waiting for your answer`,
    content: (person) => ({
      preview: `Accept or decline the session ${from} proposed.`,
      heading: `${from} is waiting for your answer`,
      paragraphs: [`Hi ${person.firstName}, ${from} proposed a session and hasn't heard back yet. A quick yes or no helps them plan.`],
      details: sessionDetails(meeting, to, person.timezone),
      button: { label: "Answer in the chat", url: meeting.chatUrl },
    }),
  };
}

/** To both people, shortly before a confirmed session starts. */
export function startReminders(meeting: MeetingInfo): MemberMail[] {
  return meeting.people.map((userId) => {
    const partner = firstName(meeting.names.get(otherOf(meeting, userId)) ?? "your partner");
    return {
      userId,
      kind: "activity",
      subject: `Starting soon: ${meeting.topic} with ${partner}`,
      content: (person) => ({
        preview: `Your session starts in about 10 minutes.`,
        heading: "Your session starts in about 10 minutes",
        paragraphs: [`Hi ${person.firstName}, ${partner} will meet you soon. Open the chat and join the call when you're ready.`],
        details: sessionDetails(meeting, userId, person.timezone),
        button: { label: "Join from the chat", url: meeting.chatUrl },
      }),
    };
  });
}

/** To the receiver of a new swap request. */
export async function mailSwapRequest(receiverId: string, senderId: string, youTeach: string, youLearn: string, message: string | null) {
  const names = await namesFor(createAdminClient(), [senderId]);
  const from = names.get(senderId) ?? "A member";
  await mailMembers([{
    userId: receiverId,
    kind: "activity",
    subject: `${firstName(from)} wants to swap skills with you`,
    content: (person) => ({
      preview: `${firstName(from)} can teach you ${youLearn}.`,
      heading: "You have a new swap request",
      paragraphs: [`Hi ${person.firstName}, ${from} would like to swap skills with you.`, ...(message ? [`Their note: “${message}”`] : [])],
      details: [["They teach you", youLearn], ["You teach them", youTeach]],
      button: { label: "See the request", url: appUrl("/swaps") },
    }),
  }]);
}

/** To the sender, when their request is accepted. */
export async function mailSwapAccepted(senderId: string, receiverId: string, chatId: string | null) {
  const names = await namesFor(createAdminClient(), [receiverId]);
  const who = firstName(names.get(receiverId) ?? "Your partner");
  await mailMembers([{
    userId: senderId,
    kind: "activity",
    subject: `${who} accepted your swap request`,
    content: (person) => ({
      preview: "Your chat is open. Say hello and plan your first session.",
      heading: `${who} said yes!`,
      paragraphs: [`Hi ${person.firstName}, ${who} accepted your swap request. A private chat is open for you both: agree on goals and propose your first session.`],
      button: { label: "Open the chat", url: appUrl(chatId ? `/messages?room=${chatId}` : "/messages") },
    }),
  }]);
}
