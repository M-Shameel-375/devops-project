"use client";

import { CheckCircle2, LifeBuoy, Loader2, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Badge, EmptyState, ErrorNote, formatDateTime, RowsSkeleton } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { SUPPORT_KINDS, SUPPORT_STATUS_LABELS, supportKindLabel, type SupportKind, type SupportRequest } from "@/shared/support/support";
import { Card, CardHeader, PageHeader } from "@/shared/ui/page-parts";

const TONES = { open: "warning", in_progress: "info", closed: "neutral" } as const;
const loadRequests = () => appFetch<SupportRequest[]>("/api/me/support");

/** Write to the Skill-Verse team, and see their answers. Answers also arrive as notifications. */
export function SupportView() {
  const { data, error, loading, setData } = useApiData(loadRequests, "/api/me/support");
  const [kind, setKind] = useState<SupportKind>("support");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    try {
      const created = await appFetch<SupportRequest>("/api/me/support", { method: "POST", body: { kind, subject: subject.trim(), message: message.trim() } });
      setData((current) => [created, ...(current ?? [])]);
      setSubject("");
      setMessage("");
      toast.success("Sent. We'll answer here and in your notifications.");
    } catch (sendError) {
      toast.error(sendError instanceof Error ? sendError.message : "Your request couldn't be sent.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <PageHeader description="Ask the Skill-Verse team for help, report a problem, or ask for your data to be deleted." title="Help and support" />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Card className="h-fit">
          <CardHeader description="Usually answered within a day." title="New request" />
          <form className="grid gap-4 p-4 sm:p-5" onSubmit={(event) => void submit(event)}>
            <Select label="What's it about?" onChange={(value) => setKind(value as SupportKind)} options={SUPPORT_KINDS} value={kind} />
            <label className="grid gap-1.5 text-[13px] font-semibold">
              Subject
              <Input className="h-10 font-normal" maxLength={120} onChange={(event) => setSubject(event.target.value)} placeholder="In a few words" required value={subject} />
            </label>
            <label className="grid gap-1.5 text-[13px] font-semibold">
              Details
              <textarea className="min-h-32 w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) p-3 text-sm font-normal outline-none focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)" maxLength={2000} minLength={10} onChange={(event) => setMessage(event.target.value)} placeholder="What happened, and what you'd like us to do. To report a member, you can also use Report on their profile or chat." required value={message} />
              <small className="justify-self-end font-normal text-(--text-subtle) tabular-nums">{message.length}/2000</small>
            </label>
            <Button disabled={sending || subject.trim().length < 3 || message.trim().length < 10} type="submit">
              {sending ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />} Send request
            </Button>
          </form>
        </Card>

        <Card className="h-fit">
          <CardHeader title="Your requests" />
          {error && <ErrorNote message={error} />}
          {loading && !data && <RowsSkeleton label="Loading your requests" rows={3} />}
          {data && data.length === 0 && <EmptyState icon={LifeBuoy} text="When you send a request, it shows here with our answer." title="No requests yet" />}
          <ul className="divide-y divide-(--line)">
            {(data ?? []).map((item) => (
              <li className="grid gap-2 px-4 py-4 sm:px-5" key={item.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm font-semibold">{item.subject}</strong>
                  <Badge tone={TONES[item.status]}>{SUPPORT_STATUS_LABELS[item.status]}</Badge>
                </div>
                <p className="line-clamp-3 text-sm text-(--text-muted) whitespace-pre-wrap">{item.message}</p>
                <small className="text-xs text-(--text-subtle)">{supportKindLabel(item.kind)} · sent {formatDateTime(item.createdAt)}</small>
                {item.reply && (
                  <div className="rounded-xl border border-(--primary-soft-line) bg-(--primary-soft) p-3">
                    <p className="mb-1 flex items-center gap-1.5 text-[13px] font-semibold text-(--on-primary-soft)"><CheckCircle2 size={13} /> Skill-Verse team{item.repliedAt && ` · ${formatDateTime(item.repliedAt)}`}</p>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{item.reply}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
