import { NextResponse } from "next/server";

import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActivityCategory } from "@/shared/activity/user-activity";
import { withHttpMetrics } from "@/lib/http-metrics";

type ActivityLogRow = {
  id: string;
  action: string;
  entity_type: ActivityCategory | null;
  metadata: { detail?: string } | null;
  created_at: string;
  profiles: {
    display_name: string | null;
    username: string | null;
    university_email: string | null;
  } | {
    display_name: string | null;
    username: string | null;
    university_email: string | null;
  }[] | null;
};

function formatActivityRows(rows: ActivityLogRow[]) {
  return rows.map((row) => {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    return {
      id: row.id,
      user: profile?.display_name || profile?.username || "Unknown User",
      email: profile?.university_email || "",
      event: row.action,
      detail: row.metadata?.detail || row.entity_type || "",
      category: row.entity_type || "Account",
      createdAt: row.created_at,
    };
  });
}

async function __httpMetrics_GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin("viewer");
  if (auth instanceof NextResponse) return auth;

  const { id: userId } = await params;
  const { data, error } = await createAdminClient()
    .from("user_activity_logs")
    .select(`
      id,
      action,
      entity_type,
      metadata,
      created_at,
      profiles:user_id ( display_name, username, university_email )
    `)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    console.error("Failed to load user activity logs.", error);
    return NextResponse.json({ error: "Unable to load activity logs." }, { status: 500 });
  }

  return NextResponse.json(formatActivityRows((data ?? []) as ActivityLogRow[]), {
    headers: { "Cache-Control": "no-store" },
  });
}

export const GET = withHttpMetrics("GET", "/api/admin/users/[id]/activity", __httpMetrics_GET);
