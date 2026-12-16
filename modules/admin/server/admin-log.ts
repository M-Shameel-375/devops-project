import type { AdminActor } from "@/modules/admin/server/admin-auth";
import type { AuditAction } from "@/modules/admin/lib/permissions";
import { createAdminClient } from "@/lib/supabase/admin";

interface AdminLogEntry {
  actor: AdminActor;
  action: AuditAction;
  targetUserId?: string | null;
  targetLabel?: string | null;
  reason?: string | null;
}

/** Records an admin action. Returns false if it couldn't be saved, so the route can warn. */
export async function writeAdminLog({ actor, action, targetUserId, targetLabel, reason }: AdminLogEntry) {
  const { error } = await createAdminClient().from("admin_logs").insert({
    admin_id: actor.user.id,
    action,
    target_type: "user",
    target_user_id: targetUserId ?? null,
    target_label: targetLabel ?? null,
    reason: reason ?? null,
  });

  if (error) {
    console.error("Failed to write admin log.", error);
    return false;
  }

  return true;
}

export const LOG_WARNING = "The action worked, but it couldn't be added to the audit log.";

export interface AuditRow {
  id: string;
  action: string;
  reason: string | null;
  actor: string;
  target: string;
  createdAt: string;
  /** Extra detail for exports. */
  actorId?: string | null;
  actorEmail?: string | null;
  targetId?: string | null;
  targetEmail?: string | null;
}

/** Reads the audit log with readable names. Pass a user ID for one account's history. */
export async function getAuditRows({ limit = 1000, targetUserId }: { limit?: number; targetUserId?: string } = {}) {
  const service = createAdminClient();
  let query = service
    .from("admin_logs")
    .select("id, action, reason, admin_id, target_user_id, target_label, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (targetUserId) query = query.eq("target_user_id", targetUserId);

  const [{ data: logs, error }, { data: users, error: usersError }] = await Promise.all([
    query,
    service.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);

  if (error || usersError) throw error ?? usersError;

  const byId = new Map(users.users.map((user) => [user.id, user]));
  const nameFor = (id: string | null) => {
    const user = id ? byId.get(id) : undefined;
    return user ? user.user_metadata?.display_name || user.user_metadata?.full_name || user.email || null : null;
  };
  const emailFor = (id: string | null) => (id ? byId.get(id)?.email ?? null : null);

  return logs.map((row): AuditRow => ({
    id: row.id,
    action: row.action,
    reason: row.reason,
    actor: nameFor(row.admin_id) ?? "Removed administrator",
    target: nameFor(row.target_user_id) ?? row.target_label ?? "Removed account",
    createdAt: row.created_at,
    actorId: row.admin_id,
    actorEmail: emailFor(row.admin_id),
    targetId: row.target_user_id,
    targetEmail: emailFor(row.target_user_id),
  }));
}
