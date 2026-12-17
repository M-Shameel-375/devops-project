import { NextResponse } from "next/server";

import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { getAuditRows } from "@/modules/admin/server/admin-log";
import { createAdminClient } from "@/lib/supabase/admin";
import { withHttpMetrics } from "@/lib/http-metrics";

const CHART_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

async function __httpMetrics_GET() {
  const actor = await requireAdmin("viewer");
  if (actor instanceof NextResponse) return actor;

  const service = createAdminClient();
  const count = (table: string) => service.from(table).select("id", { count: "exact", head: true });

  const [auth, suspended, admins, offers, sessions, reports, recent, requests, upcoming] = await Promise.all([
    service.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    count("profiles").eq("is_banned", true),
    count("profiles").eq("role", "admin"),
    service.from("user_skills").select("id", { count: "exact", head: true }).is("archived_at", null).eq("moderation_status", "active"),
    service.from("swap_requests").select("id", { count: "exact", head: true }).eq("status", "accepted"),
    count("reports").in("status", ["pending", "reviewing"]),
    getAuditRows({ limit: 6 }).catch(() => []),
    // Before the help-requests table exists this is an error, and counts as none.
    service.from("support_requests").select("id", { count: "exact", head: true }).neq("status", "closed"),
    service.from("swap_meetings").select("id", { count: "exact", head: true }).eq("status", "confirmed").gte("starts_at", new Date().toISOString()),
  ]);

  if (auth.error) {
    console.error("Failed to load overview.", auth.error);
    return NextResponse.json({ error: "Unable to load the overview." }, { status: 500 });
  }

  const users = auth.data.users;
  const now = Date.now();
  const today = new Date(now).toISOString().slice(0, 10);
  const days = Array.from({ length: CHART_DAYS }, (_, index) => {
    const date = new Date(new Date(today).getTime() - (CHART_DAYS - 1 - index) * DAY_MS);
    const key = date.toISOString().slice(0, 10);

    return {
      date: key,
      label: date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
      count: users.filter((user) => user.created_at.slice(0, 10) === key).length,
    };
  });

  return NextResponse.json(
    {
      totals: {
        users: users.length,
        newThisWeek: users.filter((user) => now - new Date(user.created_at).getTime() <= 7 * DAY_MS).length,
        activeThisWeek: users.filter(
          (user) => user.last_sign_in_at && now - new Date(user.last_sign_in_at).getTime() <= 7 * DAY_MS,
        ).length,
        verified: users.filter((user) => user.email_confirmed_at).length,
        suspended: suspended.count ?? 0,
        admins: admins.count ?? 0,
        offers: offers.count ?? 0,
        sessions: sessions.count ?? 0,
        reports: reports.count ?? 0,
        requests: requests.count ?? 0,
        upcomingSessions: upcoming.count ?? 0,
      },
      signups: days,
      recent,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export const GET = withHttpMetrics("GET", "/api/admin/overview", __httpMetrics_GET);
