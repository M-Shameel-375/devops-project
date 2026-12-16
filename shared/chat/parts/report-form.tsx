"use client";

import { useState, type FormEvent } from "react";

import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { REPORT_REASONS, type ReportReason } from "@/shared/chat/chat";

/** Reporting a person or one message to the admin team. */
export function ReportForm({ name, aboutMessage, onClose, onSubmit }: { name: string; aboutMessage: boolean; onClose: () => void; onSubmit: (reason: ReportReason, details: string) => Promise<void> }) {
  const [reason, setReason] = useState<ReportReason>("harassment");
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    try {
      await onSubmit(reason, details.trim());
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="grid gap-4" onSubmit={(event) => void handleSubmit(event)}>
      <Select label="What happened?" onChange={(value) => setReason(value as ReportReason)} options={REPORT_REASONS.map((item) => ({ value: item.value, label: item.label }))} value={reason} />
      <label className="grid gap-1 text-[13px] font-semibold text-(--text-muted)">
        More details (optional)
        <textarea className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2.5 text-sm font-normal text-(--text) transition duration-150 outline-none focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)" maxLength={1000} onChange={(event) => setDetails(event.target.value)} rows={3} value={details} />
      </label>
      <p className="rounded-lg bg-(--surface-2) px-3 py-2.5 text-xs leading-relaxed text-(--text-muted)">
        {aboutMessage ? "The message is flagged for review. " : ""}A report lets an admin read this conversation to review it. Nobody else can. {name} won&apos;t be told who reported.
      </p>
      <div className="flex justify-end gap-2">
        <Button onClick={onClose} type="button" variant="outline">Cancel</Button>
        <Button disabled={sending} type="submit" variant="destructive">{sending ? "Sending" : "Send report"}</Button>
      </div>
    </form>
  );
}
