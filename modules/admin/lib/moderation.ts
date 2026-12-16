/** Shapes for the admin catalog, conversations and reports pages. */

import type { ChatMessageType } from "@/shared/chat/chat";

export interface CatalogCategory {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  skillCount: number;
}

export interface CatalogSkill {
  id: string;
  name: string;
  description: string | null;
  categoryId: string | null;
  category: string;
  isActive: boolean;
  createdAt: string;
  offers: number;
  requests: number;
}

export interface AdminCatalog {
  categories: CatalogCategory[];
  skills: CatalogSkill[];
}

export interface PersonRef {
  id: string;
  name: string;
  username: string;
}

export type ChatOversightState = "active" | "ended" | "paused";

export interface AdminConversation {
  id: string;
  people: [PersonRef, PersonRef];
  /** What each of the two teaches, in the same order as people. */
  teaches: [string | null, string | null];
  state: ChatOversightState;
  lockReason: string | null;
  lockedAt: string | null;
  messageCount: number;
  lastMessageAt: string | null;
  createdAt: string;
  openReports: number;
}

export type ReportStatus = "pending" | "reviewing" | "resolved" | "dismissed";

export interface AdminReport {
  id: string;
  reporter: PersonRef;
  reported: PersonRef;
  reason: string;
  description: string | null;
  status: ReportStatus;
  conversationId: string | null;
  messageId: string | null;
  createdAt: string;
  resolvedAt: string | null;
  resolutionNote: string | null;
  /** How many reports the reported person has in total. */
  reportsAgainst: number;
}

export interface ReportedMessage {
  id: string;
  senderId: string | null;
  type: ChatMessageType;
  content: string;
  mediaUrl: string | null;
  createdAt: string;
  deleted: boolean;
  flagged: boolean;
}

export interface AdminReportDetail extends AdminReport {
  conversation: { id: string; lockedAt: string | null; lockReason: string | null; messages: ReportedMessage[] } | null;
}

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  pending: "New",
  reviewing: "In review",
  resolved: "Resolved",
  dismissed: "Dismissed",
};
