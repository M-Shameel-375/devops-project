import { createAdminClient } from "@/lib/supabase/admin";

export type NotificationType =
  | "swap_request"
  | "swap_accepted"
  | "swap_rejected"
  | "swap_cancelled"
  | "swap_paused"
  | "swap_resumed"
  | "swap_restart"
  | "new_match"
  | "listing_removed"
  | "listing_restored"
  | "chat_message"
  | "chat_locked"
  | "report_update"
  | "admin_warning"
  | "session_proposed"
  | "session_update"
  | "review_received"
  | "call_started"
  | "support_update";

interface NotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string;
}

/**
 * Saves in-app notifications. People who turned them off in Preferences get none.
 * A failure is logged and never stops the action that caused it.
 */
export async function notify(items: NotificationInput[]) {
  if (items.length === 0) return;

  const service = createAdminClient();
  const ids = [...new Set(items.map((item) => item.userId))];
  const { data: muted } = await service.from("user_preferences").select("user_id").in("user_id", ids).eq("inapp_notifications", false);
  const mutedIds = new Set((muted ?? []).map((row) => row.user_id));
  const rows = items
    .filter((item) => !mutedIds.has(item.userId))
    .map((item) => ({ user_id: item.userId, type: item.type, title: item.title, body: item.body, link: item.link }));

  if (rows.length === 0) return;

  const { error } = await service.from("notifications").insert(rows);
  if (error) console.error("Failed to save notifications.", error);
}
