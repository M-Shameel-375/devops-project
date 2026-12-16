import { createAdminClient } from "@/lib/supabase/admin";
import { renderEmail, type EmailContent } from "./email-layout";
import { sendEmail, type Sender } from "./send-email";

/**
 * - activity: swaps and sessions. Skipped for people who turned email off in Preferences.
 * - security: password and account changes. Always sent, because they protect the account.
 * - team: messages from the Skill-Verse team. Always sent.
 */
export type MailKind = "activity" | "security" | "team";

const FOOTERS: Record<MailKind, string> = {
  activity: "You get this because email updates are on. You can turn them off in Skill-Verse under Preferences → Notifications.",
  security: "This is a security notice about your Skill-Verse account. It's always sent, even with email updates off.",
  team: "This message is from the Skill-Verse team about your account.",
};

const SENDER: Record<MailKind, Sender> = { activity: "updates", security: "security", team: "team" };

export interface Recipient {
  email: string;
  firstName: string;
  timezone: string;
  wantsEmail: boolean;
}

/** Email, first name, time zone and email choice for each person. People without an email are left out. */
export async function loadRecipients(userIds: string[]) {
  const ids = [...new Set(userIds)];
  const recipients = new Map<string, Recipient>();
  if (!ids.length) return recipients;

  const service = createAdminClient();
  const [{ data: profiles }, { data: prefs }, users] = await Promise.all([
    service.from("profiles").select("id, display_name, full_name, username").in("id", ids),
    service.from("user_preferences").select("user_id, email_notifications, timezone").in("user_id", ids),
    Promise.all(ids.map((id) => service.auth.admin.getUserById(id).then(({ data }) => data.user).catch(() => null))),
  ]);

  for (const user of users) {
    if (!user?.email) continue;
    const profile = (profiles ?? []).find((row) => row.id === user.id);
    const pref = (prefs ?? []).find((row) => row.user_id === user.id);
    const name = profile?.display_name || profile?.full_name || profile?.username || "there";
    recipients.set(user.id, {
      email: user.email,
      firstName: name.split(" ")[0],
      timezone: pref?.timezone || "Asia/Karachi",
      wantsEmail: pref?.email_notifications !== false,
    });
  }
  return recipients;
}

export interface MemberMail {
  userId: string;
  kind: MailKind;
  subject: string;
  /** Built per person, so it can greet them and show times in their own time zone. */
  content: (recipient: Recipient) => Omit<EmailContent, "footer">;
  replyTo?: string;
}

/** Sends each mail to its member. Never throws; returns how many were sent. */
export async function mailMembers(mails: MemberMail[]) {
  if (!mails.length) return 0;
  try {
    const recipients = await loadRecipients(mails.map((mail) => mail.userId));
    const results = await Promise.all(
      mails.map((mail) => {
        const recipient = recipients.get(mail.userId);
        if (!recipient || (mail.kind === "activity" && !recipient.wantsEmail)) return false;
        const { html, text } = renderEmail({ ...mail.content(recipient), footer: FOOTERS[mail.kind] });
        return sendEmail({ to: recipient.email, subject: mail.subject, html, text, from: SENDER[mail.kind], replyTo: mail.replyTo });
      }),
    );
    return results.filter(Boolean).length;
  } catch (error) {
    console.error("Failed to send member emails.", error);
    return 0;
  }
}

/** "Tuesday 25 November, 7:30 pm" in the person's own time zone. */
export function formatForRecipient(iso: string, timezone: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true, timeZone: timezone }).format(new Date(iso)) + ` (${timezone.replace(/_/g, " ")})`;
  } catch {
    return new Date(iso).toUTCString();
  }
}
