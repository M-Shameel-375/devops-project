/** Help requests: members write to Skill-Verse, admins answer them. Shared by both sides. */

export const SUPPORT_KINDS = [
  { value: "support", label: "Help using Skill-Verse" },
  { value: "account", label: "Account or sign-in" },
  { value: "safety", label: "A problem with another member" },
  { value: "data_removal", label: "Delete my data" },
  { value: "feedback", label: "Idea or feedback" },
] as const;

export type SupportKind = (typeof SUPPORT_KINDS)[number]["value"];
export type SupportStatus = "open" | "in_progress" | "closed";

export const SUPPORT_STATUS_LABELS: Record<SupportStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  closed: "Closed",
};

export const supportKindLabel = (kind: string) => SUPPORT_KINDS.find((item) => item.value === kind)?.label ?? "Help";

export interface SupportRequest {
  id: string;
  kind: SupportKind;
  subject: string;
  message: string;
  status: SupportStatus;
  reply: string | null;
  repliedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** What the admin list adds: who wrote in, and which admin answered. */
export interface AdminSupportRequest extends SupportRequest {
  user: { id: string; name: string; email: string };
  repliedBy: string | null;
}

export const SUPPORT_COLUMNS = "id, user_id, kind, subject, message, status, admin_reply, replied_by, replied_at, created_at, updated_at";

export interface SupportRow {
  id: string;
  user_id: string;
  kind: SupportKind;
  subject: string;
  message: string;
  status: SupportStatus;
  admin_reply: string | null;
  replied_by: string | null;
  replied_at: string | null;
  created_at: string;
  updated_at: string;
}

export function toSupportRequest(row: SupportRow): SupportRequest {
  return {
    id: row.id,
    kind: row.kind,
    subject: row.subject,
    message: row.message,
    status: row.status,
    reply: row.admin_reply,
    repliedAt: row.replied_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
