import { NextResponse } from "next/server";

import { getAdminUser } from "@/modules/admin/server/admin-auth";
import { withHttpMetrics } from "@/lib/http-metrics";

async function __httpMetrics_GET() {
  const user = await getAdminUser();

  if (!user) {
    return NextResponse.json(
      { error: "Administrator access required." },
      { status: 403 },
    );
  }

  return NextResponse.json(
    {
      authenticated: true,
      mfaRequired: process.env.ADMIN_REQUIRE_MFA === "true",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export const GET = withHttpMetrics("GET", "/api/admin/session", __httpMetrics_GET);
