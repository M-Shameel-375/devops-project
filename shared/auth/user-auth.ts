import { NextResponse } from "next/server";
import { cache } from "react";

import { initialsFor } from "@/lib/initials";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export interface AppUser {
  id: string;
  name: string;
  email: string;
  initials: string;
  avatarUrl: string | null;
  username: string;
  headline: string;
  location: string;
  bio: string;
  emailVerified: boolean;
  hasPassword: boolean;
  joinedAt: string;
  isAdmin: boolean;
  /** False until the welcome steps are finished or skipped. */
  onboardingCompleted: boolean;
  /** When the username was last changed, for the once-a-week rule. */
  usernameChangedAt: string | null;
}

export interface SignedInUser {
  id: string;
  email: string;
}

/**
 * Suspension checks are remembered for a short while, so busy screens like chat
 * don't add a database trip to every request. A suspension applies within this time.
 */
const BAN_CHECK_TTL_MS = 30_000;
const banChecks = new Map<string, { banned: boolean; at: number }>();

async function isBanned(id: string) {
  const known = banChecks.get(id);
  if (known && Date.now() - known.at < BAN_CHECK_TTL_MS) return known.banned;

  const { data: profile } = await createAdminClient().from("profiles").select("is_banned").eq("id", id).maybeSingle();
  const banned = Boolean(profile?.is_banned);
  if (banChecks.size > 5000) banChecks.clear();
  banChecks.set(id, { banned, at: Date.now() });
  return banned;
}

/**
 * Returns the signed-in user, or the error response to send back.
 * The session token is checked locally where possible, so API calls skip a trip to the auth server.
 */
export async function requireUser(): Promise<SignedInUser | NextResponse> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (error || !id) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  if (await isBanned(id)) return NextResponse.json({ error: "This account is suspended." }, { status: 403 });

  return { id, email: typeof data.claims.email === "string" ? data.claims.email : "" };
}

/**
 * The signed-in user's details for the app shell, or null when signed out.
 * It reads the verified session token and one profile row, so pages don't wait on the auth server.
 */
export const getAppUser = cache(async (): Promise<AppUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;

  const { data: profile } = await createAdminClient()
    .from("profiles")
    .select("display_name, full_name, username, avatar_url, headline, location, bio, role, is_email_verified, created_at, onboarding_completed, last_username_change")
    .eq("id", claims.sub)
    .maybeSingle();

  const metadata = (claims.user_metadata ?? {}) as Record<string, unknown>;
  const providers = ((claims.app_metadata as { providers?: string[] } | undefined)?.providers ?? []) as string[];
  const email = typeof claims.email === "string" ? claims.email : "";
  const text = (value: unknown) => (typeof value === "string" ? value : "");
  const name = profile?.display_name || profile?.full_name || text(metadata.full_name) || text(metadata.name) || email.split("@")[0] || "Learner";

  return {
    id: claims.sub,
    name,
    email,
    initials: initialsFor(name),
    avatarUrl: profile?.avatar_url ?? (text(metadata.avatar_url) || null),
    username: profile?.username ?? "",
    headline: profile?.headline ?? "",
    location: profile?.location ?? "",
    bio: profile?.bio ?? "",
    // Signing in already requires a confirmed email, and Google confirms it.
    emailVerified: profile?.is_email_verified !== false || metadata.email_verified === true,
    hasPassword: providers.includes("email"),
    joinedAt: profile?.created_at ?? new Date(0).toISOString(),
    isAdmin: profile?.role === "admin",
    // A missing profile row shouldn't trap anyone in the welcome steps.
    onboardingCompleted: profile ? profile.onboarding_completed !== false : true,
    usernameChangedAt: profile?.last_username_change ?? null,
  };
});
