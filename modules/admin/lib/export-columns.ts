/**
 * The columns each admin screen exports. Readable labels, one value per cell,
 * and dates in ISO format so spreadsheets and scripts can sort them.
 */
import type { ActivityRow } from "@/modules/admin/components/admin-data";
import type { Overview, User } from "@/modules/admin/components/types";
import type { AdminAiRequest, AdminListing, AdminNotification, AdminSession, AdminSwap, AdminTrust } from "@/modules/admin/lib/api-types";
import type { ExportColumn } from "@/modules/admin/lib/export";
import type { AdminConversation, AdminReport, CatalogCategory, CatalogSkill } from "@/modules/admin/lib/moderation";
import { ACCESS_LABELS, AUDIT_ACTIONS, type AdminAccess, type AuditAction } from "@/modules/admin/lib/permissions";
import type { AuditRow } from "@/modules/admin/server/admin-log";
import { SUPPORT_KINDS, type AdminSupportRequest } from "@/shared/support/support";

const when = (value: string | null | undefined) => value ?? "";

export const USER_COLUMNS: ExportColumn<User>[] = [
  { label: "User ID", value: (row) => row.id },
  { label: "Name", value: (row) => row.name },
  { label: "Email", value: (row) => row.email },
  { label: "Role", value: (row) => row.role },
  { label: "Status", value: (row) => row.status },
  { label: "Email verified", value: (row) => row.verified },
  { label: "Profile complete %", value: (row) => row.profileCompletion },
  { label: "Trust Score", value: (row) => row.trust },
  { label: "Joined", value: (row) => row.joined },
  { label: "Last activity", value: (row) => row.activity },
];

export const ACTIVITY_COLUMNS: ExportColumn<ActivityRow>[] = [
  { label: "Time", value: (row) => row.createdAt },
  { label: "Member", value: (row) => row.user },
  { label: "Email", value: (row) => row.email },
  { label: "Category", value: (row) => row.category },
  { label: "Event", value: (row) => row.event },
  { label: "Detail", value: (row) => row.detail },
  { label: "Entry ID", value: (row) => row.id },
];

export const REQUEST_COLUMNS: ExportColumn<AdminSupportRequest>[] = [
  { label: "Request ID", value: (row) => row.id },
  { label: "Received", value: (row) => row.createdAt },
  { label: "Member", value: (row) => row.user.name },
  { label: "Email", value: (row) => row.user.email },
  { label: "Type", value: (row) => SUPPORT_KINDS.find((kind) => kind.value === row.kind)?.label ?? row.kind },
  { label: "Subject", value: (row) => row.subject },
  { label: "Message", value: (row) => row.message },
  { label: "Status", value: (row) => row.status },
  { label: "Reply", value: (row) => row.reply },
  { label: "Replied by", value: (row) => row.repliedBy },
  { label: "Replied at", value: (row) => when(row.repliedAt) },
  { label: "Last updated", value: (row) => row.updatedAt },
];

export const LISTING_COLUMNS: ExportColumn<AdminListing>[] = [
  { label: "Listing ID", value: (row) => row.id },
  { label: "Skill", value: (row) => row.skillName },
  { label: "Category", value: (row) => row.category },
  { label: "Type", value: (row) => (row.type === "teach" ? "Teaches" : "Wants to learn") },
  { label: "Level", value: (row) => row.level },
  { label: "Owner", value: (row) => row.owner.name },
  { label: "Owner username", value: (row) => row.owner.username },
  { label: "Visibility", value: (row) => row.visibility },
  { label: "Moderation", value: (row) => row.moderationStatus },
  { label: "Moderation reason", value: (row) => row.moderationReason },
  { label: "Wants in exchange", value: (row) => (row.openToAny ? "Open to anything" : row.exchange.join("; ")) },
  { label: "Archived", value: (row) => when(row.archivedAt) },
  { label: "Created", value: (row) => row.createdAt },
];

export const SWAP_COLUMNS: ExportColumn<AdminSwap>[] = [
  { label: "Swap ID", value: (row) => row.id },
  { label: "Status", value: (row) => row.status },
  { label: "Sent by", value: (row) => row.sender.name },
  { label: "Sender teaches", value: (row) => row.senderTeaches },
  { label: "Sent to", value: (row) => row.receiver.name },
  { label: "Receiver teaches", value: (row) => row.receiverTeaches },
  { label: "Message", value: (row) => row.message },
  { label: "Sent", value: (row) => row.createdAt },
  { label: "Answered", value: (row) => when(row.respondedAt) },
  { label: "Cancelled by", value: (row) => row.cancelledBy },
  { label: "Cancel reason", value: (row) => row.cancelReason },
];

export const SESSION_COLUMNS: ExportColumn<AdminSession>[] = [
  { label: "Session ID", value: (row) => row.id },
  { label: "Topic", value: (row) => row.topic },
  { label: "Starts", value: (row) => row.startsAt },
  { label: "Minutes", value: (row) => row.minutes },
  { label: "State", value: (row) => row.state },
  { label: "Teacher", value: (row) => row.teacher.name },
  { label: "Learner", value: (row) => row.learner.name },
  { label: "Proposed by", value: (row) => row.proposedBy },
  { label: "Note", value: (row) => row.note },
  { label: "Booked", value: (row) => row.createdAt },
  { label: "Completed", value: (row) => when(row.completedAt) },
];

export const SKILL_COLUMNS: ExportColumn<CatalogSkill>[] = [
  { label: "Skill ID", value: (row) => row.id },
  { label: "Skill", value: (row) => row.name },
  { label: "Category", value: (row) => row.category },
  { label: "Active", value: (row) => row.isActive },
  { label: "People teaching", value: (row) => row.offers },
  { label: "People learning", value: (row) => row.requests },
  { label: "Description", value: (row) => row.description },
  { label: "Added", value: (row) => row.createdAt },
];

export const CATEGORY_COLUMNS: ExportColumn<CatalogCategory>[] = [
  { label: "Category ID", value: (row) => row.id },
  { label: "Category", value: (row) => row.name },
  { label: "Active", value: (row) => row.isActive },
  { label: "Skills", value: (row) => row.skillCount },
  { label: "Description", value: (row) => row.description },
];

export const REPORT_COLUMNS: ExportColumn<AdminReport>[] = [
  { label: "Report ID", value: (row) => row.id },
  { label: "Received", value: (row) => row.createdAt },
  { label: "Status", value: (row) => row.status },
  { label: "Reason", value: (row) => row.reason },
  { label: "Details", value: (row) => row.description },
  { label: "Reported by", value: (row) => row.reporter.name },
  { label: "Reported member", value: (row) => row.reported.name },
  { label: "Reports against them", value: (row) => row.reportsAgainst },
  { label: "About a chat", value: (row) => Boolean(row.conversationId) },
  { label: "Resolved", value: (row) => when(row.resolvedAt) },
  { label: "Resolution note", value: (row) => row.resolutionNote },
];

export const CONVERSATION_COLUMNS: ExportColumn<AdminConversation>[] = [
  { label: "Conversation ID", value: (row) => row.id },
  { label: "Member A", value: (row) => row.people[0].name },
  { label: "A teaches", value: (row) => row.teaches[0] },
  { label: "Member B", value: (row) => row.people[1].name },
  { label: "B teaches", value: (row) => row.teaches[1] },
  { label: "State", value: (row) => row.state },
  { label: "Messages", value: (row) => row.messageCount },
  { label: "Open reports", value: (row) => row.openReports },
  { label: "Paused reason", value: (row) => row.lockReason },
  { label: "Last message", value: (row) => when(row.lastMessageAt) },
  { label: "Started", value: (row) => row.createdAt },
];

export const AUDIT_COLUMNS: ExportColumn<AuditRow>[] = [
  { label: "Time", value: (row) => row.createdAt },
  { label: "Action", value: (row) => AUDIT_ACTIONS[row.action as AuditAction]?.label ?? row.action },
  { label: "Action code", value: (row) => row.action },
  { label: "Category", value: (row) => AUDIT_ACTIONS[row.action as AuditAction]?.category ?? "" },
  { label: "Administrator", value: (row) => row.actor },
  { label: "Administrator email", value: (row) => row.actorEmail },
  { label: "Administrator ID", value: (row) => row.actorId },
  { label: "Target", value: (row) => row.target },
  { label: "Target email", value: (row) => row.targetEmail },
  { label: "Target ID", value: (row) => row.targetId },
  { label: "Reason or detail", value: (row) => row.reason },
  { label: "Entry ID", value: (row) => row.id },
];

export interface AdministratorRow {
  id: string;
  name: string;
  email: string;
  isRoot: boolean;
  access: AdminAccess;
}

export const ADMINISTRATOR_COLUMNS: ExportColumn<AdministratorRow>[] = [
  { label: "Admin ID", value: (row) => row.id },
  { label: "Name", value: (row) => row.name },
  { label: "Email", value: (row) => row.email },
  { label: "Access", value: (row) => ACCESS_LABELS[row.access] },
  { label: "Root", value: (row) => row.isRoot },
];

export const NOTIFICATION_COLUMNS: ExportColumn<AdminNotification>[] = [
  { label: "Time", value: (row) => row.createdAt },
  { label: "Type", value: (row) => row.kind },
  { label: "Title", value: (row) => row.title },
  { label: "Detail", value: (row) => row.detail },
  { label: "Link", value: (row) => row.href },
];

export const AI_REQUEST_COLUMNS: ExportColumn<AdminAiRequest>[] = [
  { label: "Time", value: (row) => row.createdAt },
  { label: "Member", value: (row) => row.user },
  { label: "Member ID", value: (row) => row.userId },
  { label: "Type", value: (row) => (row.kind === "ask" ? "Question" : "Notes") },
  { label: "Visibility", value: (row) => (row.visibility === "shared" ? "Both people" : row.visibility === "private" ? "Only them" : "") },
  { label: "Result", value: (row) => row.status },
  { label: "Model", value: (row) => row.model },
  { label: "Prompt tokens", value: (row) => row.promptTokens },
  { label: "Answer tokens", value: (row) => row.completionTokens },
  { label: "Time taken (ms)", value: (row) => row.latencyMs },
  { label: "Error", value: (row) => row.error },
  { label: "Conversation ID", value: (row) => row.conversationId },
];

type TrustEntry = AdminTrust["history"][number];
export const TRUST_HISTORY_COLUMNS: ExportColumn<TrustEntry>[] = [
  { label: "Time", value: (row) => row.at },
  { label: "From", value: (row) => row.from },
  { label: "To", value: (row) => row.to },
  { label: "Change", value: (row) => row.to - row.from },
  { label: "Source", value: (row) => row.source },
  { label: "Reason", value: (row) => row.reason },
];

/** The overview as one row per measure, which reads well in every format. */
export type OverviewMetric = { section: string; measure: string; value: string | number };

export function overviewMetrics(overview: Overview): OverviewMetric[] {
  const t = overview.totals;
  return [
    { section: "Members", measure: "Total accounts", value: t.users },
    { section: "Members", measure: "New this week", value: t.newThisWeek },
    { section: "Members", measure: "Active this week", value: t.activeThisWeek },
    { section: "Members", measure: "Verified emails", value: t.verified },
    { section: "Members", measure: "Suspended", value: t.suspended },
    { section: "Members", measure: "Administrators", value: t.admins },
    { section: "Skill swap", measure: "Skill listings", value: t.offers },
    { section: "Skill swap", measure: "Swaps", value: t.sessions },
    { section: "Skill swap", measure: "Sessions coming up", value: t.upcomingSessions },
    { section: "Safety and support", measure: "Open reports", value: t.reports },
    { section: "Safety and support", measure: "Open help requests", value: t.requests },
    ...overview.signups.map((day) => ({ section: "Sign-ups by day", measure: day.date, value: day.count })),
  ];
}

export const OVERVIEW_COLUMNS: ExportColumn<OverviewMetric>[] = [
  { label: "Section", value: (row) => row.section },
  { label: "Measure", value: (row) => row.measure },
  { label: "Value", value: (row) => row.value },
];
