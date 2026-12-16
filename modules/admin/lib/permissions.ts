/**
 * Administrator access rules, shared by the API routes and the admin UI.
 * The API routes are what enforce them. The UI only hides what would be refused.
 *
 * - root: everything, including managing other administrators.
 * - editor: view users and manage regular user accounts.
 * - viewer: read-only.
 */

export type AdminAccess = "root" | "editor" | "viewer";
export type AssignableAccess = Exclude<AdminAccess, "root">;

const RANK: Record<AdminAccess, number> = { viewer: 0, editor: 1, root: 2 };

export const ACCESS_LABELS: Record<AdminAccess, string> = {
  root: "Full access",
  editor: "Editor",
  viewer: "Viewer",
};

export const ACCESS_DESCRIPTIONS: Record<AssignableAccess, string> = {
  editor: "Can view users, suspend or reinstate accounts, and end sessions.",
  viewer: "Can view users and the audit log, but can't change anything.",
};

export function hasAccess(access: AdminAccess, minimum: AdminAccess) {
  return RANK[access] >= RANK[minimum];
}

/** An admin with no stored level is read-only, so a missing value never grants more. */
export function parseAssignableAccess(value: unknown): AssignableAccess {
  return value === "editor" ? "editor" : "viewer";
}

export interface UserActionContext {
  actorId: string;
  actorAccess: AdminAccess;
  targetId: string;
  targetIsAdmin: boolean;
  targetIsRoot: boolean;
}

/** Returns why an action on another account is refused, or null when it is allowed. */
export function userActionRefusal({ actorId, actorAccess, targetId, targetIsAdmin, targetIsRoot }: UserActionContext) {
  if (!hasAccess(actorAccess, "editor")) return "Your access level is view only.";
  if (targetId === actorId) return "You can't do this to your own account.";
  if (targetIsRoot) return "The root administrator is protected.";
  if (targetIsAdmin && actorAccess !== "root") return "Only the root administrator can change another administrator.";
  return null;
}

export type AuditCategory = "Accounts" | "Access" | "Admins" | "Content" | "Safety";

export const AUDIT_ACTIONS = {
  user_suspended: { label: "Account suspended", category: "Accounts", tone: "danger" },
  user_reinstated: { label: "Account reinstated", category: "Accounts", tone: "good" },
  user_deleted: { label: "Account deleted", category: "Accounts", tone: "danger" },
  sessions_ended: { label: "All sessions ended", category: "Access", tone: "neutral" },
  admin_added: { label: "Administrator added", category: "Admins", tone: "good" },
  admin_access_changed: { label: "Administrator access changed", category: "Admins", tone: "neutral" },
  admin_removed: { label: "Administrator removed", category: "Admins", tone: "danger" },
  admin_password_changed: { label: "Administrator changed their password", category: "Admins", tone: "neutral" },
  listing_removed: { label: "Skill listing taken down", category: "Content", tone: "danger" },
  listing_restored: { label: "Skill listing restored", category: "Content", tone: "good" },
  swap_cancelled: { label: "Swap cancelled by an admin", category: "Content", tone: "danger" },
  catalog_skill_added: { label: "Skill added to the catalog", category: "Content", tone: "good" },
  catalog_skill_changed: { label: "Catalog skill changed", category: "Content", tone: "neutral" },
  catalog_category_added: { label: "Skill category added", category: "Content", tone: "good" },
  catalog_category_changed: { label: "Skill category changed", category: "Content", tone: "neutral" },
  chat_locked: { label: "Chat paused", category: "Safety", tone: "danger" },
  chat_unlocked: { label: "Chat resumed", category: "Safety", tone: "good" },
  report_chat_viewed: { label: "Reported chat opened", category: "Safety", tone: "neutral" },
  report_updated: { label: "Report status changed", category: "Safety", tone: "neutral" },
  user_warned: { label: "Member warned", category: "Safety", tone: "danger" },
  message_removed: { label: "Chat message removed", category: "Safety", tone: "danger" },
  trust_adjusted: { label: "Trust Score adjusted", category: "Safety", tone: "neutral" },
  trust_recalculated: { label: "Trust Score recalculated", category: "Safety", tone: "neutral" },
  request_updated: { label: "Help request answered", category: "Accounts", tone: "good" },
  session_cancelled: { label: "Swap session cancelled by an admin", category: "Content", tone: "danger" },
  ai_settings_changed: { label: "AI assistant settings changed", category: "Content", tone: "neutral" },
  data_exported: { label: "Data exported", category: "Access", tone: "neutral" },
  email_sent: { label: "Email sent to member", category: "Accounts", tone: "neutral" },
} as const satisfies Record<string, { label: string; category: AuditCategory; tone: string }>;

export type AuditAction = keyof typeof AUDIT_ACTIONS;
