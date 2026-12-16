"use client";

import { Hand, Mic, MicOff, Send, Video, VideoOff } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { clockTime } from "./call-room-controls";
import type { SessionGoal } from "./types";
import type { ChatLine } from "./use-jitsi";

/** Chat for this call only. */
export function CallChatPanel({ lines, partnerFirst, canSend, onSend }: { lines: ChatLine[]; partnerFirst: string; canSend: boolean; onSend: (text: string) => void }) {
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [lines]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onSend(text);
    setDraft("");
  }

  return (
    <>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        <p className="rounded-lg bg-(--call-surface-2) p-2 text-center text-xs text-(--call-muted)">Messages here last for this call only. Use the swap chat for anything to keep.</p>
        {lines.map((line) => (
          <div className={cn("flex flex-col", line.mine ? "items-end" : "items-start")} key={line.id}>
            <span className="mb-0.5 text-[11px] text-(--call-muted)">{line.mine ? "You" : line.name} · {clockTime(line.at)}</span>
            <p className={cn("max-w-[85%] rounded-xl px-3 py-1.5 text-sm wrap-anywhere", line.mine ? "rounded-br-sm bg-(--primary-solid) text-(--on-primary)" : "rounded-bl-sm bg-(--call-surface-2)")}>{line.text}</p>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <form className="flex shrink-0 gap-2 border-t border-(--call-line) p-2.5" onSubmit={submit}>
        <input aria-label="Message" className="h-10 min-w-0 flex-1 rounded-full border border-(--call-line) bg-(--call-bg) px-4 text-sm outline-none placeholder:text-(--call-muted) focus:border-(--primary-solid)" disabled={!canSend} maxLength={500} onChange={(event) => setDraft(event.target.value)} placeholder={`Message ${partnerFirst}`} value={draft} />
        <button aria-label="Send" className="grid size-10 shrink-0 place-items-center rounded-full bg-(--primary-solid) text-(--on-primary) disabled:opacity-40" disabled={!draft.trim() || !canSend} type="submit"><Send size={16} /></button>
      </form>
    </>
  );
}

/** How much of the booked time is used, and the swap's goals to tick off. */
export function CallAgendaPanel({ goals, now, startsAt, minutes, onToggle }: { goals: SessionGoal[]; now: number; startsAt: string | null; minutes: number | null; onToggle: (goal: SessionGoal) => void }) {
  const start = startsAt ? Date.parse(startsAt) : null;
  const used = start !== null && minutes ? Math.min(100, Math.max(0, ((now - start) / (minutes * 60_000)) * 100)) : null;
  const done = goals.filter((goal) => goal.done).length;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4">
      {used !== null && (
        <div className="mb-4">
          <div className="mb-1.5 flex justify-between text-[13px]"><span className="font-semibold">Booked time used</span><span className="text-(--call-muted) tabular-nums">{Math.round(used)}%</span></div>
          <div className="h-1.5 overflow-hidden rounded-full bg-(--call-surface-2)"><span className="block h-full rounded-full bg-(--primary-solid) transition-[width] duration-1000" style={{ width: `${used}%` }} /></div>
        </div>
      )}
      <p className="mb-2 flex justify-between text-[13px] font-semibold"><span>Goals</span><span className="text-(--call-muted) tabular-nums">{done}/{goals.length}</span></p>
      {goals.length ? (
        <ul className="grid gap-1">
          {goals.map((goal) => (
            <li key={goal.id}>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-sm hover:bg-(--call-surface-2)">
                <input checked={goal.done} className="size-4 accent-(--primary-solid)" onChange={() => onToggle(goal)} type="checkbox" />
                <span className={cn(goal.done && "text-(--call-muted) line-through")}>{goal.title}</span>
              </label>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-(--call-muted)">No goals yet. Add them in the swap chat&apos;s plan.</p>
      )}
      <p className="mt-3 text-xs text-(--call-muted)">Ticking a goal saves it to your swap plan for both of you.</p>
    </div>
  );
}

/** Private notes for this call, to copy or download. */
export function CallNotesPanel({ notes, onChange }: { notes: string; onChange: (notes: string) => void }) {
  function copy() {
    void navigator.clipboard.writeText(notes).then(() => toast.success("Notes copied.", { position: "top-center" }));
  }

  function download() {
    const url = URL.createObjectURL(new Blob([notes], { type: "text/plain" }));
    Object.assign(document.createElement("a"), { href: url, download: "session-notes.txt" }).click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 p-3">
      <textarea aria-label="Your notes" className="min-h-0 flex-1 resize-none rounded-xl border border-(--call-line) bg-(--call-bg) p-3 text-sm leading-relaxed outline-none placeholder:text-(--call-muted) focus:border-(--primary-solid)" onChange={(event) => onChange(event.target.value)} placeholder="Write down what you learn, links, and what to practise next. Only you see these." value={notes} />
      <div className="flex gap-2">
        <Button className="flex-1" disabled={!notes.trim()} onClick={copy} size="sm" type="button" variant="outline">Copy</Button>
        <Button className="flex-1" disabled={!notes.trim()} onClick={download} size="sm" type="button" variant="outline">Download</Button>
      </div>
    </div>
  );
}

export interface CallPerson {
  id: string;
  name: string;
  role: string;
  handRaised: boolean;
  /** Null when we can't tell (for the other person). */
  muted: boolean | null;
  cameraOff: boolean | null;
}

/** Who is in the call, who is speaking, and their mic and camera when known. */
export function CallPeoplePanel({ people, speakingId, partnerFirst, alone }: { people: CallPerson[]; speakingId: string | null | undefined; partnerFirst: string; alone: boolean }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-3">
      <p className="mb-2 px-1 text-xs font-semibold text-(--call-muted)">In this call · {people.length}</p>
      {people.map((person) => (
        <div className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-(--call-surface-2)" key={person.id}>
          <span className={cn("grid size-9 place-items-center rounded-full bg-(--primary-soft) text-xs font-semibold text-(--on-primary-soft) ring-2", speakingId === person.id ? "ring-(--primary-solid)" : "ring-transparent")}>{person.name.slice(0, 2).toUpperCase()}</span>
          <span className="grid min-w-0 flex-1"><strong className="truncate text-sm font-semibold">{person.name}</strong><small className="text-xs text-(--call-muted)">{person.role}</small></span>
          {person.handRaised && <Hand className="text-(--warning)" size={15} />}
          {person.muted !== null && (person.muted ? <MicOff className="text-(--call-danger)" size={15} /> : <Mic className="text-(--call-muted)" size={15} />)}
          {person.cameraOff !== null && (person.cameraOff ? <VideoOff className="text-(--call-muted)" size={15} /> : <Video className="text-(--call-muted)" size={15} />)}
        </div>
      ))}
      {alone && <p className="mt-2 px-1 text-sm text-(--call-muted)">{partnerFirst} hasn&apos;t joined yet.</p>}
    </div>
  );
}
