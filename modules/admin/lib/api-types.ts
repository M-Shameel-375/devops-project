/** Shapes the admin API routes send to the admin screens. */

import type { SwapStatus } from "@/modules/peer-to-peer/lib/swaps";

export interface AdminListing {
  id: string;
  skillName: string;
  category: string;
  type: "teach" | "learn";
  level: string;
  visibility: "public" | "hidden";
  moderationStatus: "active" | "removed";
  moderationReason: string | null;
  archivedAt: string | null;
  createdAt: string;
  /** What the member wants back (offers) or can teach back (requests). */
  exchange: string[];
  openToAny: boolean;
  owner: { id: string; name: string; username: string };
}

export interface AdminSwap {
  id: string;
  status: SwapStatus;
  sender: { id: string; name: string };
  receiver: { id: string; name: string };
  senderTeaches: string;
  receiverTeaches: string;
  message: string;
  createdAt: string;
  respondedAt: string | null;
  cancelReason: string | null;
  cancelledBy: string | null;
}

/** A swap session (scheduled lesson) as the admin sessions page shows it. */
export type AdminSessionState = "requested" | "upcoming" | "live" | "completed" | "missed" | "cancelled";

export interface AdminSession {
  id: string;
  topic: string;
  startsAt: string;
  minutes: number;
  status: string;
  state: AdminSessionState;
  note: string | null;
  teacher: { id: string; name: string };
  learner: { id: string; name: string };
  proposedBy: string;
  createdAt: string;
  completedAt: string | null;
}

export type AdminNotificationKind = "Report" | "Request" | "Security" | "Signup" | "Admin";

/** Something that needs an admin's attention, for the bell and the Notifications page. */
export interface AdminNotification {
  id: string;
  kind: AdminNotificationKind;
  title: string;
  detail: string;
  href: string;
  createdAt: string;
}

/** A member's Trust Score as the admin Trust tab shows it. */
export interface AdminTrust {
  saved: number;
  score: number;
  adjustment: number;
  penalty: number;
  reportPenalty: number;
  limit: number;
  parts: { key: string; weight: number; points: number }[];
  history: { id: string; from: number; to: number; source: string; reason: string; at: string }[];
  warning?: string;
}

export interface AdminAiRequest {
  id: string;
  userId: string | null;
  user: string;
  conversationId: string | null;
  kind: "ask" | "notes";
  visibility: "private" | "shared" | null;
  status: "ok" | "error" | "limited" | "disabled" | "refused";
  model: string | null;
  promptTokens: number | null;
  completionTokens: number | null;
  latencyMs: number | null;
  error: string | null;
  createdAt: string;
}

export interface AdminAiSettings {
  assistantEnabled: boolean;
  notesEnabled: boolean;
  dailyAsks: number;
  dailyNotes: number;
  updatedAt: string | null;
}

export interface AdminAiOverview {
  settings: AdminAiSettings;
  provider: { provider: string; model: string; backups: string[] } | null;
  stats: {
    asksToday: number;
    notesToday: number;
    failedToday: number;
    limitedToday: number;
    peopleToday: number;
    requests30d: number;
    tokens30d: number;
    averageLatencyMs: number | null;
    sharedShare: number;
    sharedAnswers: number;
    notes: number;
  };
  daily: { date: string; asks: number; notes: number; failed: number }[];
  topUsers: { id: string; name: string; requests: number }[];
  requests: AdminAiRequest[];
}
