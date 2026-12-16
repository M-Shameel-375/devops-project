"use client";

import { Loader2, Send } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Modal } from "@/components/app-ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { adminFetch } from "@/modules/admin/lib/admin-api";

/** Ready-made starting points. The admin can change every word before sending. */
const TEMPLATES = [
  {
    id: "restored",
    label: "Account restored",
    subject: "Your Skill-Verse account is active again",
    message: "Good news: we've reviewed your account and restored it. You can sign in again and carry on with your swaps.\n\nPlease keep to the community guidelines, so swaps stay safe and friendly for everyone.",
  },
  {
    id: "suspended",
    label: "Account suspended",
    subject: "About your Skill-Verse account",
    message: "We've suspended your account after a review, so you can't sign in for now.\n\nIf you think this is a mistake, reply to this email and tell us what happened. We read every reply.",
  },
  {
    id: "warning",
    label: "Friendly warning",
    subject: "A note about your recent activity on Skill-Verse",
    message: "We had a report about your recent activity. We haven't restricted your account, but please keep to the community guidelines: be respectful, keep swaps on Skill-Verse, and never ask for money.\n\nThanks for helping keep Skill-Verse a good place to learn.",
  },
  { id: "custom", label: "Write your own", subject: "", message: "" },
] as const;

interface Props {
  open: boolean;
  userId: string;
  name: string;
  status: string;
  onClose: () => void;
  onSent: () => void;
}

/** Writes an email to one member, sent from the team address and kept in the audit log. */
export function EmailUserDialog({ open, userId, name, status, onClose, onSent }: Props) {
  const first = name.split(" ")[0];
  const start = TEMPLATES.find((item) => item.id === (status === "Suspended" ? "suspended" : "custom"))!;
  const [template, setTemplate] = useState<string>(start.id);
  const [subject, setSubject] = useState<string>(start.subject);
  const [message, setMessage] = useState<string>(start.message);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  function pick(id: string) {
    const chosen = TEMPLATES.find((item) => item.id === id)!;
    setTemplate(id);
    setSubject(chosen.subject);
    setMessage(chosen.message);
    setError("");
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (subject.trim().length < 3 || message.trim().length < 10) return setError("Add a subject and a message of at least a sentence.");
    setSending(true);
    setError("");
    try {
      await adminFetch(`/api/admin/users/${userId}/email`, { method: "POST", body: { subject: subject.trim(), message: message.trim() } });
      onSent();
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "The email couldn't be sent.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal description={`From the Skill-Verse team address. It starts "Hi ${first}," and is saved in the audit log.`} onClose={onClose} open={open} title={`Email ${name}`} wide>
      <form className="grid gap-4" onSubmit={(event) => void send(event)}>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Start from">
          {TEMPLATES.map((item) => (
            <button
              aria-checked={template === item.id}
              className={cn("h-8 rounded-full border px-3 text-[13px] font-semibold transition-colors duration-150", template === item.id ? "border-(--primary-solid) bg-(--primary-soft) text-(--on-primary-soft)" : "border-(--line) hover:border-(--line-strong)")}
              key={item.id}
              onClick={() => pick(item.id)}
              role="radio"
              type="button"
            >
              {item.label}
            </button>
          ))}
        </div>
        <Input aria-label="Subject" maxLength={120} onChange={(event) => setSubject(event.target.value)} placeholder="Subject" value={subject} />
        <label className="grid gap-1">
          <textarea aria-label="Message" className="min-h-40 w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2 text-sm leading-relaxed outline-none focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)" maxLength={3000} onChange={(event) => setMessage(event.target.value)} placeholder="Write your message. A blank line starts a new paragraph." value={message} />
          <span className="text-right text-xs text-(--text-subtle)">{message.length}/3000</span>
        </label>
        {error && <p className="text-[13px] text-(--danger)">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-(--line) pt-4">
          <Button onClick={onClose} type="button" variant="outline">Cancel</Button>
          <Button disabled={sending} type="submit">{sending ? <Loader2 className="animate-spin" size={15} /> : <Send size={15} />} Send email</Button>
        </div>
      </form>
    </Modal>
  );
}
