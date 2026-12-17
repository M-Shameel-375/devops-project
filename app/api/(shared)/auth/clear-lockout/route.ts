import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { withHttpMetrics } from "@/lib/http-metrics";

/** A completed password reset proves the user owns the email, so it lifts any lockout. */
async function __httpMetrics_POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { error } = await createAdminClient().rpc("clear_login_failures", { p_email: user.email });
  if (error) {
    console.error("Unable to clear login failures.", error.message);
    return NextResponse.json({ error: "Unable to clear lockout." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

export const POST = withHttpMetrics("POST", "/api/auth/clear-lockout", __httpMetrics_POST);
