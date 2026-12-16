/**
 * Sends email through Resend's API. Server only: it reads the API key.
 *
 * Each kind of mail has its own sender, so people can tell at a glance what it is.
 * All of them can be changed in the environment without touching code.
 */

export type Sender = "updates" | "security" | "team";

const DOMAIN = process.env.EMAIL_DOMAIN || "skill-verse.tech";

const SENDERS: Record<Sender, string> = {
  updates: process.env.EMAIL_FROM_UPDATES || `Skill-Verse <updates@${DOMAIN}>`,
  security: process.env.EMAIL_FROM_SECURITY || `Skill-Verse Security <security@${DOMAIN}>`,
  team: process.env.EMAIL_FROM_TEAM || `Skill-Verse Team <team@${DOMAIN}>`,
};

/** Where replies go. Unset means replies go to the sender. */
const REPLY_TO = process.env.EMAIL_REPLY_TO || undefined;

/** The app's public address, for links inside mails. */
export function appUrl(path = "/") {
  const base = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
  return new URL(path, base).toString();
}

export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  from?: Sender;
  /** Overrides the default reply address, for example a support inbox. */
  replyTo?: string;
}

/** Sends one mail. Returns false (and logs) on failure; it never throws, so the action that caused it still succeeds. */
export async function sendEmail({ to, subject, html, text, from = "updates", replyTo }: OutgoingEmail) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error("Email not sent: RESEND_API_KEY is not set in this environment (on Vercel: Settings → Environment Variables, then redeploy).", subject);
    return false;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: SENDERS[from], to: [to], subject, html, text, reply_to: replyTo ?? REPLY_TO }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      console.error("Resend refused an email.", response.status, await response.text().catch(() => ""));
      return false;
    }
    return true;
  } catch (error) {
    console.error("Failed to send an email.", error);
    return false;
  }
}

/** What's set up for sending, without revealing any secret. For the admin email status check. */
export function emailSetup() {
  return {
    resendKey: Boolean(process.env.RESEND_API_KEY),
    cronSecret: Boolean(process.env.CRON_SECRET),
    siteUrl: appUrl("/"),
    senders: SENDERS,
  };
}
