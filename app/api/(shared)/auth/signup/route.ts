import { NextResponse } from "next/server";

import { authErrorMessage } from "@/shared/auth/messages";
import { createClient } from "@/lib/supabase/server";
import { recordActivity } from "@/shared/activity/user-activity";
import { signUpSchema } from "@/shared/auth/schemas";
import { withHttpMetrics } from "@/lib/http-metrics";

async function __httpMetrics_POST(request: Request) {
  const body = signUpSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json(
      { error: body.error.issues[0]?.message ?? "Please check your details." },
      { status: 400 },
    );
  }

  const normalizedEmail = body.data.email.trim().toLowerCase();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password: body.data.password,
    options: {
      emailRedirectTo: new URL("/confirm?next=/dashboard", request.url).toString(),
      data: { full_name: `${body.data.firstName} ${body.data.lastName}`.trim() },
    },
  });

  if (error) {
    return NextResponse.json({ error: authErrorMessage(error, "Your account couldn't be created. Please try again.") }, { status: error.status ?? 500 });
  }

  if (data.user && data.user.identities?.length === 0) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }

  if (data.user) {
    await recordActivity(data.user.id, "Account", "Signed up", "Created an account with email and password.");
  }

  return NextResponse.json({
    email: normalizedEmail,
    hasSession: Boolean(data.session),
  });
}

export const POST = withHttpMetrics("POST", "/api/auth/signup", __httpMetrics_POST);
