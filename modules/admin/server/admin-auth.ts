import type { User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

import {
  hasAccess,
  parseAssignableAccess,
  userActionRefusal,
  type AdminAccess,
} from "@/modules/admin/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { initialsFor } from "@/lib/initials";
import { createAdminClient } from "@/lib/supabase/admin";

/** Key in app_metadata, which users can't edit themselves, that stores the access level. */
export const ADMIN_ACCESS_KEY = "admin_access";

/** Set ROOT_ADMIN_EMAIL in the environment. When it is missing, no account has root access. */
export const rootAdminEmail = (process.env.ROOT_ADMIN_EMAIL ?? "").trim().toLowerCase();

export interface AdminActor {
  user: User;
  access: AdminAccess;
}

export function isRootEmail(email: string | undefined) {
  return Boolean(rootAdminEmail) && email?.trim().toLowerCase() === rootAdminEmail;
}

export function accessForUser(user: Pick<User, "email" | "app_metadata">): AdminAccess {
  return isRootEmail(user.email) ? "root" : parseAssignableAccess(user.app_metadata?.[ADMIN_ACCESS_KEY]);
}

type ActorResult =
  | { actor: AdminActor; failure?: undefined }
  | { actor?: undefined; failure: "unauthenticated" | "forbidden" };

/**
 * Checking an admin takes two trips: the auth server for the session, and the profile for the role.
 * Every admin screen makes several calls, so a session that passed is trusted for a short while.
 * A removed role or ended session stops working within this time.
 */
const ACTOR_TTL_MS = 30_000;
const checkedActors = new Map<string, { actor: AdminActor; at: number }>();

async function resolveActor(): Promise<ActorResult> {
  // The admin panel's own session, never the member session from the main site.
  const supabase = await createClient("admin");
  // The token's signature is checked locally, so this costs no trip.
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if (!claims?.sub) return { failure: "unauthenticated" };

  const sessionKey = `${claims.sub}:${typeof claims.session_id === "string" ? claims.session_id : ""}`;
  const known = checkedActors.get(sessionKey);
  if (known && Date.now() - known.at < ACTOR_TTL_MS && process.env.ADMIN_REQUIRE_MFA !== "true") return { actor: known.actor };

  // Both checks at once: the session with the auth server, and the role in the profile.
  const [{ data: { user } }, { data: profile, error }] = await Promise.all([
    supabase.auth.getUser(),
    createAdminClient().from("profiles").select("role").eq("id", claims.sub).maybeSingle(),
  ]);

  if (!user || user.id !== claims.sub) return { failure: "unauthenticated" };
  if (error || profile?.role !== "admin") return { failure: "forbidden" };

  if (process.env.ADMIN_REQUIRE_MFA === "true") {
    const { data: assurance, error: assuranceError } =
      await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

    if (assuranceError || assurance?.currentLevel !== "aal2") {
      return { failure: "forbidden" };
    }
  }

  const actor = { user, access: accessForUser(user) };
  if (checkedActors.size > 1000) checkedActors.clear();
  checkedActors.set(sessionKey, { actor, at: Date.now() });
  return { actor };
}

export async function getAdminUser(): Promise<User | null> {
  return (await resolveActor()).actor?.user ?? null;
}

export interface AdminProfile {
  id: string;
  name: string;
  email: string;
  initials: string;
  avatarUrl: string | null;
  username: string;
  bio: string;
  access: AdminAccess;
  hasPassword: boolean;
}

export { initialsFor };

/** The signed-in administrator's details, or null when they aren't an administrator. */
export async function getAdminProfile(): Promise<AdminProfile | null> {
  const { actor } = await resolveActor();
  if (!actor) return null;

  const { user, access } = actor;
  const { data: profile } = await createAdminClient()
    .from("profiles")
    .select("display_name, username, avatar_url, bio")
    .eq("id", user.id)
    .maybeSingle();

  const name = profile?.display_name || user.user_metadata?.full_name || user.user_metadata?.name || profile?.username || user.email || "Administrator";

  return {
    id: user.id,
    name,
    email: user.email ?? "",
    initials: initialsFor(name),
    avatarUrl: profile?.avatar_url ?? user.user_metadata?.avatar_url ?? null,
    username: profile?.username ?? "",
    bio: profile?.bio ?? "",
    access,
    hasPassword: (user.identities ?? []).some((identity) => identity.provider === "email"),
  };
}

/** Returns the signed-in administrator, or the error response to send back. */
export async function requireAdmin(minimum: AdminAccess = "viewer"): Promise<AdminActor | NextResponse> {
  const { actor, failure } = await resolveActor();

  if (failure === "unauthenticated") {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  if (!actor) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  if (!hasAccess(actor.access, minimum)) {
    return NextResponse.json({ error: "Your access level doesn't allow this action." }, { status: 403 });
  }

  return actor;
}

/** Checks that this administrator may act on the target account. Null means allowed. */
export async function refuseUserAction(actor: AdminActor, targetId: string): Promise<NextResponse | null> {
  const service = createAdminClient();
  const [{ data: target, error: targetError }, { data: profile, error: profileError }] = await Promise.all([
    service.auth.admin.getUserById(targetId),
    service.from("profiles").select("role").eq("id", targetId).maybeSingle(),
  ]);

  if (targetError || profileError || !target.user) {
    return NextResponse.json({ error: "User account was not found." }, { status: 404 });
  }

  const refusal = userActionRefusal({
    actorId: actor.user.id,
    actorAccess: actor.access,
    targetId,
    targetIsAdmin: profile?.role === "admin",
    targetIsRoot: isRootEmail(target.user.email),
  });

  return refusal ? NextResponse.json({ error: refusal }, { status: 403 }) : null;
}

/** Deletes every session of a user, so they are signed out on all devices. */
export async function endUserSessions(userId: string) {
  const { error } = await createAdminClient().rpc("admin_end_user_sessions", { p_user_id: userId });

  if (error) {
    console.error("Failed to end user sessions.", error);
    return false;
  }

  return true;
}
