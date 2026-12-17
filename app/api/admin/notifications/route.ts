import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import type { AdminNotification } from "@/modules/admin/lib/api-types";
import { AUDIT_ACTIONS, type AuditAction } from "@/modules/admin/lib/permissions";
import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

const DAY_MS = 24 * 60 * 60 * 1000;
const LIMIT = 60;

const REPORT_REASONS: Record<string, string> = {
  harassment: "harassment",
  spam: "spam",
  no_show: "missing a session",
  inappropriate: "inappropriate content",
  fraud: "fraud",
  other: "something else",
};

/**
 * What needs an admin's attention, built from what happened on the platform:
 * new reports, help requests, sign-ups, locked sign-ins and other admins' actions.
 * Read and unread is kept per admin in their browser.
 */
async function __httpMetrics_GET() {
  const actor = await requireAdmin("viewer");
  if (actor instanceof NextResponse) return actor;

  const service = createAdminClient();
  const since = (days: number) => new Date(Date.now() - days * DAY_MS).toISOString();

  const [reports, requests, users, locks, logs] = await Promise.all([
    service.from("reports").select("id, reason_category, status, created_at").gte("created_at", since(14)).order("created_at", { ascending: false }).limit(25),
    service.from("support_requests").select("id, subject, kind, created_at").neq("status", "closed").gte("created_at", since(30)).order("created_at", { ascending: false }).limit(25),
    service.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    service.from("auth_login_attempts").select("email, failed_count, locked_until, last_failed_at").gte("last_failed_at", since(3)).gte("failed_count", 3).order("last_failed_at", { ascending: false }).limit(15),
    service.from("admin_logs").select("id, action, admin_id, target_label, created_at").neq("admin_id", actor.user.id).gte("created_at", since(7)).order("created_at", { ascending: false }).limit(20),
  ]);

  const accounts = users.data?.users ?? [];
  const nameOf = (id: string | null) => {
    const user = accounts.find((item) => item.id === id);
    return user ? user.user_metadata?.display_name || user.user_metadata?.full_name || user.email || "An administrator" : "An administrator";
  };

  const items: AdminNotification[] = [
    ...(reports.data ?? []).map((row) => ({
      id: `report-${row.id}`,
      kind: "Report" as const,
      title: row.status === "pending" ? "New report to review" : "Report in review",
      detail: `A member was reported for ${REPORT_REASONS[row.reason_category as string] ?? "a problem"}.`,
      href: "/admin/safety/reports",
      createdAt: row.created_at as string,
    })),
    ...(requests.data ?? []).map((row) => ({
      id: `request-${row.id}`,
      kind: "Request" as const,
      title: "New help request",
      detail: row.subject as string,
      href: "/admin/users/requests",
      createdAt: row.created_at as string,
    })),
    ...accounts
      .filter((user) => Date.now() - Date.parse(user.created_at) <= 7 * DAY_MS)
      .map((user) => ({
        id: `signup-${user.id}`,
        kind: "Signup" as const,
        title: "New account",
        detail: `${user.user_metadata?.display_name || user.user_metadata?.full_name || user.email || "Someone"} joined${user.app_metadata?.provider === "google" ? " with Google" : ""}.`,
        href: `/admin/users/${user.id}`,
        createdAt: user.created_at,
      })),
    ...(locks.data ?? []).map((row) => ({
      id: `security-${row.email}-${row.last_failed_at}`,
      kind: "Security" as const,
      title: row.locked_until && Date.parse(row.locked_until as string) > Date.now() ? "Sign-in locked" : "Repeated failed sign-ins",
      detail: `${row.email}: ${row.failed_count} wrong passwords in a row.`,
      href: "/admin/users/activity",
      createdAt: row.last_failed_at as string,
    })),
    ...(logs.data ?? []).map((row) => ({
      id: `admin-${row.id}`,
      kind: "Admin" as const,
      title: AUDIT_ACTIONS[row.action as AuditAction]?.label ?? "Admin action",
      detail: `${nameOf(row.admin_id as string | null)}${row.target_label ? ` · ${row.target_label}` : ""}`,
      href: "/admin/logs",
      createdAt: row.created_at as string,
    })),
  ];

  items.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return NextResponse.json(items.slice(0, LIMIT), { headers: { "Cache-Control": "no-store" } });
}

export const GET = withHttpMetrics("GET", "/api/admin/notifications", __httpMetrics_GET);
