import type { SwapTrack } from "@/modules/peer-to-peer/lib/swaps";
/** The learning side of a chat: a shared plan, sessions and reviews. */

export type Side = "me" | "them";
export type MeetingStatus = "proposed" | "confirmed" | "declined" | "cancelled" | "completed";

export interface RoomGoal {
  id: string;
  teacher: Side;
  title: string;
  done: boolean;
  createdAt: string;
}

export interface RoomMeeting {
  id: string;
  topic: string;
  startsAt: string;
  minutes: number;
  note: string | null;
  status: MeetingStatus;
  teacher: Side;
  proposedByMe: boolean;
}

export interface RoomReview {
  stars: number;
  body: string | null;
  updatedAt: string;
}

export interface SwapRoomData {
  swapRequestId: string;
  goals: RoomGoal[];
  meetings: RoomMeeting[];
  myReview: RoomReview | null;
  /** Shown once you have left your own review. */
  theirReview: RoomReview | null;
  completedSessions: number;
  /** Every skill swap with this person; each has its own plan. */
  tracks: SwapTrack[];
}

export interface RoomMedia {
  photos: { id: string; url: string; caption: string; createdAt: string; mine: boolean }[];
  links: { id: string; url: string; createdAt: string; mine: boolean }[];
  code: { id: string; preview: string; createdAt: string; mine: boolean }[];
}

export const MEETING_LENGTHS = [30, 45, 60, 90, 120] as const;

export const MEETING_STATUS_LABELS: Record<MeetingStatus, string> = {
  proposed: "Waiting for a reply",
  confirmed: "Confirmed",
  declined: "Declined",
  cancelled: "Cancelled",
  completed: "Completed",
};

export function formatWhen(value: string) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

export function formatMinutes(minutes: number) {
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h${minutes % 60 ? ` ${minutes % 60}m` : ""}` : `${minutes}m`;
}

/** Goals done across both sides, as a share of all goals. */
export function planProgress(goals: RoomGoal[]) {
  const done = goals.filter((goal) => goal.done).length;
  return { done, total: goals.length, percent: goals.length ? Math.round((done / goals.length) * 100) : 0 };
}
