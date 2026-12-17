import { NextResponse } from "next/server";

import { requireAdmin } from "@/modules/admin/server/admin-auth";
import { emailSetup } from "@/shared/email/send-email";
import { withHttpMetrics } from "@/lib/http-metrics";

/**
 * Shows whether this deployment can send email, without revealing any secret.
 * Open /api/admin/email-status while signed in as an admin.
 */
async function __httpMetrics_GET() {
  const actor = await requireAdmin("viewer");
  if (actor instanceof NextResponse) return actor;

  const setup = emailSetup();
  const problems = [
    !setup.resendKey && "RESEND_API_KEY is missing: no app emails can be sent. Add it in Vercel → Settings → Environment Variables, then redeploy.",
    !setup.cronSecret && "CRON_SECRET is missing: session reminders can't run.",
    setup.siteUrl.includes("localhost") && "NEXT_PUBLIC_SITE_URL is missing: links in emails point to localhost.",
  ].filter(Boolean);

  return NextResponse.json({ ready: problems.length === 0, ...setup, problems }, { headers: { "Cache-Control": "no-store" } });
}

export const GET = withHttpMetrics("GET", "/api/admin/email-status", __httpMetrics_GET);
