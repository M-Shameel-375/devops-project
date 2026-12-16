/** Shapes shared by the Sessions page, the call screens and their API routes. */

export type SessionStatus = "proposed" | "confirmed" | "declined" | "cancelled" | "completed";

export interface SessionPerson {
  id: string;
  name: string;
  username: string;
  initials: string;
  avatarUrl: string | null;
  headline: string;
  online: boolean;
}

export interface SessionGoal {
  id: string;
  title: string;
  done: boolean;
}

/** A scheduled swap session, as the Sessions page shows it. */
export interface SessionItem {
  id: string;
  conversationId: string;
  /** The skill swap this session belongs to (two people can run several in one chat). */
  swapRequestId: string;
  topic: string;
  partner: SessionPerson;
  startsAt: string;
  minutes: number;
  /** True when you're the one teaching in this session. */
  youTeach: boolean;
  status: SessionStatus;
  proposedByMe: boolean;
  goals: SessionGoal[];
  note: string;
  /** False when the swap has ended or the chat is closed, so nothing can change. */
  open: boolean;
}

/** Someone you can schedule a session with: an open swap chat. */
export interface SessionPartner {
  conversationId: string;
  /** One entry per running skill swap, so a session lands in the right plan. */
  swapRequestId: string;
  paused: boolean;
  person: SessionPerson;
  youTeach: string | null;
  youLearn: string | null;
}

export interface SessionsPayload {
  sessions: SessionItem[];
  partners: SessionPartner[];
}

/** What a call is for: a scheduled session, or a call started from the swap chat. */
export interface CallSession {
  kind: "meeting" | "chat";
  meetingId: string | null;
  conversationId: string;
  topic: string;
  partner: SessionPerson;
  startsAt: string | null;
  minutes: number | null;
  youTeach: boolean | null;
  status: SessionStatus | null;
  goals: SessionGoal[];
  note: string;
}

/** Everything the browser needs to join the Jitsi room. */
export interface CallSetup {
  session: CallSession;
  domain: string;
  scriptUrl: string;
  /** "<app id>/<room>", the full JaaS room name. */
  roomName: string;
  /** A signed pass for this person and room. Null when no JaaS key is set up yet. */
  jwt: string | null;
}

/** Calls can be joined from this long before a session starts, until this long after it ends. */
export const JOIN_EARLY_MS = 10 * 60_000;
export const JOIN_LATE_MS = 60 * 60_000;
