import { mailMembers } from "./member-mail";
import { appUrl } from "./send-email";

/** Mails about the account itself: security notices and messages from the team. They're always sent. */

const SUPPORT_REPLY_TO = process.env.EMAIL_SUPPORT || undefined;

export function mailPasswordChanged(userId: string) {
  return mailMembers([{
    userId,
    kind: "security",
    subject: "Your Skill-Verse password was changed",
    replyTo: SUPPORT_REPLY_TO,
    content: (person) => ({
      preview: "If this was you, there's nothing to do.",
      heading: "Your password was changed",
      paragraphs: [
        `Hi ${person.firstName}, the password for your Skill-Verse account was just changed.`,
        "If this was you, there's nothing more to do. If it wasn't, reset your password straight away and sign out of your other devices from Sign-in and security.",
      ],
      details: [["When", new Date().toUTCString()]],
      button: { label: "Review sign-in and security", url: appUrl("/account/security") },
      secondary: { label: "Reset my password", url: appUrl("/forgot-password") },
    }),
  }]);
}

/** Suspended or restored by an admin. The note is what the admin chose to tell them. */
export function mailAccountStatus(userId: string, suspended: boolean, note?: string) {
  return mailMembers([{
    userId,
    kind: "team",
    subject: suspended ? "Your Skill-Verse account has been suspended" : "Your Skill-Verse account is active again",
    replyTo: SUPPORT_REPLY_TO,
    content: (person) => ({
      preview: suspended ? "You can't sign in for now. Reply to this email if you think it's a mistake." : "You can sign in again.",
      heading: suspended ? "Your account has been suspended" : "Welcome back: your account is active",
      paragraphs: [
        suspended
          ? `Hi ${person.firstName}, the Skill-Verse team has suspended your account, so you can't sign in for now.`
          : `Hi ${person.firstName}, the Skill-Verse team has restored your account. You can sign in and carry on where you left off.`,
        ...(note ? [`A note from the team: ${note}`] : []),
        suspended ? "If you think this is a mistake, reply to this email and tell us why." : "Please keep to the community guidelines, so swaps stay safe for everyone.",
      ],
      button: suspended ? undefined : { label: "Sign in", url: appUrl("/login") },
    }),
  }]);
}

/** A message written by an admin, sent from the team address. */
export function mailFromTeam(userId: string, subject: string, message: string) {
  return mailMembers([{
    userId,
    kind: "team",
    subject,
    replyTo: SUPPORT_REPLY_TO,
    content: (person) => ({
      preview: message.slice(0, 90),
      heading: subject,
      paragraphs: [`Hi ${person.firstName},`, ...message.split(/\n{2,}/).map((part) => part.replace(/\n/g, " ").trim()).filter(Boolean), "— The Skill-Verse team"],
    }),
  }]);
}
