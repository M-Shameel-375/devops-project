/** Friendly wording for Supabase Auth errors, shared by every auth page. */
const MESSAGES: Record<string, string> = {
  invalid_credentials: "Incorrect email or password.",
  email_not_confirmed: "Please verify your email before signing in.",
  user_banned: "This account has been suspended. Please contact support.",
  user_already_exists: "An account with this email already exists. Please sign in.",
  email_exists: "An account with this email already exists. Please sign in.",
  weak_password: "That password is too weak. Please choose a stronger one.",
  same_password: "Your new password must be different from your current one.",
  over_email_send_rate_limit: "Too many emails were requested. Please wait a few minutes and try again.",
  over_request_rate_limit: "Too many attempts. Please wait a few minutes and try again.",
  signup_disabled: "New sign-ups are currently turned off.",
  email_provider_disabled: "Email sign-in is currently turned off.",
  email_address_invalid: "Please enter a valid email address.",
  otp_expired: "This link has expired. Please request a new one.",
  flow_state_expired: "This link has expired. Please request a new one.",
  flow_state_not_found: "Please open the link in the same browser you requested it from.",
  session_not_found: "Your session has ended. Please sign in again.",
  session_expired: "Your session has ended. Please sign in again.",
};

const FALLBACK = "Something went wrong. Please try again.";

export function authErrorMessage(error: unknown, fallback = FALLBACK) {
  const code = (error as { code?: string } | null)?.code;
  if (code && MESSAGES[code]) return MESSAGES[code];

  const message = error instanceof Error ? error.message : "";
  if (/fetch|network/i.test(message)) return "We couldn't connect. Check your internet and try again.";

  return fallback;
}

/** Messages shown on the sign-in page after a redirect, from ?error= or ?notice=. */
export const LOGIN_NOTICES: Record<string, { tone: "success" | "info" | "error"; message: string }> = {
  password_reset: { tone: "success", message: "Your password was changed. Please sign in with your new password." },
  session_ended: { tone: "info", message: "Your session has ended. Please sign in again." },
  verify_signin: { tone: "info", message: "Your email link was opened. Please sign in to continue." },
  oauth_cancelled: { tone: "info", message: "Google sign-in was cancelled." },
  oauth_callback_failed: { tone: "error", message: "Google sign-in couldn't be completed. Please try again." },
  account_suspended: { tone: "error", message: "This account has been suspended. Please contact support." },
};
