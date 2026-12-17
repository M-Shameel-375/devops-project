import { cookies } from "next/headers";
import { after, NextResponse, type NextRequest } from "next/server";
import * as z from "zod";

import { authErrorMessage } from "@/shared/auth/messages";
import { allowAuthRequest, clientAddress } from "@/shared/auth/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { recordActivity } from "@/shared/activity/user-activity";
import { REMEMBER_COOKIE, rememberCookieOptions } from "@/lib/supabase/session-cookies";
import { withHttpMetrics } from "@/lib/http-metrics";

const MAX_ATTEMPTS = 5;

const bodySchema = z.object({
  email: z.email(),
  password: z.string().min(1),
  remember: z.boolean().default(false),
  // "admin" signs in to the admin panel's own session, which never replaces the member session.
  scope: z.enum(["member", "admin"]).default("member"),
});

function failure(status: number, code: string, message: string, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ code, message, ...extra }, { status, headers: { "Cache-Control": "no-store" } });
}

function minutesUntil(time: string) {
  return Math.max(1, Math.ceil((new Date(time).getTime() - Date.now()) / 60_000));
}

function lockedMessage(minutes: number) {
  return `Too many failed attempts. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}, or reset your password.`;
}

async function __httpMetrics_POST(request: NextRequest) {
  if (!(await allowAuthRequest(`login:${clientAddress(request)}`, 20, 60))) {
    return failure(429, "rate_limited", "Too many attempts. Please wait a minute and try again.");
  }

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return failure(400, "invalid_request", "Enter a valid email and password.");

  const email = body.data.email.trim().toLowerCase();
  const service = createAdminClient();

  const [{ data: account, error: accountError }, { data: attempts, error: attemptsError }] = await Promise.all([
    service.from("user_auth_management").select("user_id, account_status, email_verified, providers").eq("email", email).maybeSingle(),
    service.from("auth_login_attempts").select("locked_until").eq("email", email).maybeSingle(),
  ]);

  if (accountError) {
    console.error("Unable to read auth management record.", accountError);
    return failure(503, "unavailable", "We can't sign you in right now. Please try again soon.");
  }

  if (!account) return failure(404, "no_account", "No account found for this email.");

  if (account.account_status !== "active") {
    return failure(403, "account_suspended", "This account has been suspended. Please contact support.");
  }

  if (!account.email_verified) {
    return failure(403, "email_not_confirmed", "Please verify your email before signing in.");
  }

  const providers: string[] = account.providers ?? [];
  if (!providers.includes("email") && providers.includes("google")) {
    return failure(400, "google_only", "This account uses Google sign-in. Please continue with Google.");
  }

  if (attemptsError) console.error("Unable to read login attempts.", attemptsError.message);

  if (attempts?.locked_until && new Date(attempts.locked_until) > new Date()) {
    const minutes = minutesUntil(attempts.locked_until);
    return failure(423, "account_locked", lockedMessage(minutes), { minutes });
  }

  const adminScope = body.data.scope === "admin";

  // Set first, so the session cookies written by sign-in get the chosen lifetime.
  // The admin session always ends with the browser, so it leaves this choice alone.
  if (!adminScope) {
    const cookieStore = await cookies();
    cookieStore.set(REMEMBER_COOKIE, body.data.remember ? "1" : "0", rememberCookieOptions(body.data.remember));
  }

  const supabase = await createClient(adminScope ? "admin" : "member");
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: body.data.password });

  if (error) {
    if (error.code === "email_not_confirmed") {
      return failure(403, "email_not_confirmed", "Please verify your email before signing in.");
    }

    if (error.code === "user_banned") {
      return failure(403, "account_suspended", "This account has been suspended. Please contact support.");
    }

    if (error.code !== "invalid_credentials") {
      return failure(error.status ?? 500, error.code ?? "auth_error", authErrorMessage(error));
    }

    await recordActivity(account.user_id, "Security", "Failed sign-in", "Incorrect email or password.");
    const { data: result, error: recordError } = await service.rpc("record_login_failure", {
      p_email: email,
      p_max_attempts: MAX_ATTEMPTS,
    });

    if (recordError) console.error("Unable to record login failure.", recordError.message);

    const record = Array.isArray(result) ? result[0] : null;

    if (record?.locked_until) {
      const minutes = minutesUntil(record.locked_until);
      return failure(423, "account_locked", lockedMessage(minutes), { minutes });
    }

    const attemptsLeft = record ? Math.max(0, MAX_ATTEMPTS - record.failed_count) : null;
    const warning = attemptsLeft !== null && attemptsLeft <= 2
      ? ` ${attemptsLeft} ${attemptsLeft === 1 ? "attempt" : "attempts"} left before your account is locked for 15 minutes.`
      : "";

    return failure(401, "invalid_credentials", `Incorrect email or password.${warning}`, { attemptsLeft });
  }

  if (adminScope) {
    const { data: profile } = await service.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
    if (profile?.role !== "admin") {
      // Only this new admin-panel session ends. Any member session stays signed in.
      await supabase.auth.signOut({ scope: "local" });
      return failure(403, "not_admin", "This account doesn't have administrator access.");
    }
  }

  // Only needed after earlier failures, and it doesn't hold up the sign-in.
  if (attempts) {
    after(async () => {
      const { error: clearError } = await service.rpc("clear_login_failures", { p_email: email });
      if (clearError) console.error("Unable to clear login failures.", clearError.message);
    });
  }

  return NextResponse.json(
    { profileComplete: data.user.user_metadata?.profile_completed === true },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export const POST = withHttpMetrics("POST", "/api/auth/login", __httpMetrics_POST);
