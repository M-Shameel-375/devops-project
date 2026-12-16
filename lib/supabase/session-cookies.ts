/** Set at sign-in. "1" keeps the session for 30 days; otherwise it ends with the browser. */
export const REMEMBER_COOKIE = "sv-remember";
export const REMEMBER_MAX_AGE = 30 * 24 * 60 * 60;

export function rememberCookieOptions(remember: boolean) {
  return {
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    ...(remember ? { maxAge: REMEMBER_MAX_AGE } : {}),
  };
}

/**
 * Supabase always asks for a 400-day cookie, so every place that writes its
 * cookies passes the options through here to apply the user's choice.
 */
export function withSessionLifetime<T extends { maxAge?: number; expires?: Date }>(options: T, remember: boolean) {
  // A max age of 0 is how a cookie gets deleted, so leave those alone.
  if (options.maxAge === 0) return options;

  const rest = { ...options };
  delete rest.maxAge;
  delete rest.expires;

  return remember ? { ...rest, maxAge: REMEMBER_MAX_AGE } : rest;
}

/**
 * The admin panel keeps its own session under this cookie name. Signing in to the
 * admin panel never replaces the member session in another tab, and the reverse.
 */
export const ADMIN_AUTH_COOKIE = "sv-admin-auth";

export type SessionScope = "member" | "admin";
