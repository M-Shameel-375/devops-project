import { NextResponse, type NextRequest } from "next/server";
import * as z from "zod";

import { allowAuthRequest, clientAddress } from "@/shared/auth/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { withHttpMetrics } from "@/lib/http-metrics";

type AccountStatus =
  | "available"
  | "email_exists"
  | "google_exists"
  | "unverified_exists"
  | "account_unavailable";

function response(
  status: AccountStatus,
  message: string,
  canReset = false,
) {
  return NextResponse.json(
    { status, message, canReset },
    { headers: { "Cache-Control": "no-store" } },
  );
}

async function __httpMetrics_GET(request: NextRequest) {
  const parsedEmail = z.email().safeParse(request.nextUrl.searchParams.get("email")?.trim().toLowerCase());
  const purpose = request.nextUrl.searchParams.get("purpose") ?? "signup";
  const isReset = purpose === "password-reset";

  if (!(await allowAuthRequest(`account-check:${clientAddress(request)}`))) {
    return NextResponse.json(
      { status: "rate_limited", message: "Too many requests. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  if (!parsedEmail.success) {
    return NextResponse.json(
      { status: "invalid", message: "Enter a valid email address." },
      { status: 400 },
    );
  }

  try {
    const supabase = createAdminClient();
    const { data: account, error } = await supabase
      .from("user_auth_management")
      .select("account_status, email_verified, providers")
      .eq("email", parsedEmail.data)
      .maybeSingle();

    if (error) {
      console.error("Unable to read auth management record.", error);
      return NextResponse.json(
        { status: "unavailable", message: "We can't check this email right now. Please try again soon." },
        { status: 503 },
      );
    }

    if (!account) {
      return response(
        "available",
        isReset ? "No account found for this email." : "Email is available.",
      );
    }

    const providers: string[] = account.providers ?? [];

    if (account.account_status !== "active") {
      return response(
        "account_unavailable",
        "This account has been suspended. Please contact support.",
      );
    }

    if (!account.email_verified) {
      return response(
        "unverified_exists",
        "This email hasn't been verified yet. Please verify it first.",
      );
    }

    if (!providers.includes("email") && providers.includes("google")) {
      return response(
        "google_exists",
        "This email uses Google sign-in, so it has no password to reset. Please continue with Google.",
      );
    }

    return response(
      "email_exists",
      "An account with this email already exists.",
      isReset,
    );
  } catch (error) {
    console.error("Unable to check account availability.", error);
    return NextResponse.json(
      { status: "unavailable", message: "We can't check this email right now. Please try again soon." },
      { status: 503 },
    );
  }
}

export const GET = withHttpMetrics("GET", "/api/auth/account-check", __httpMetrics_GET);
