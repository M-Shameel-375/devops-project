"use client";

import { CalendarPlus, Check, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";

import { Avatar } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { MEETING_LENGTHS } from "@/modules/peer-to-peer/lib/swap-room";
import { type SessionItem, type SessionPartner } from "@/shared/video-call/types";
import { first, lengthText, startOf } from "./session-helpers";
import { LengthChips, timeFor, WhenPicker, type WhenChoice } from "./when-picker";

export interface ScheduleValues {
  conversationId: string;
  swapRequestId: string;
  teacher: "me" | "them";
  topic: string;
  startsAt: string;
  minutes: number;
  note: string;
}

/** A numbered part of the form, so it reads top to bottom. */
function Part({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <section className="grid gap-2.5">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <span className="grid size-6 place-items-center rounded-full bg-(--primary-soft) text-xs font-semibold text-(--on-primary-soft)">{step}</span>
        {title}
      </h3>
      {children}
    </section>
  );
}

/** Two big buttons: who teaches in this session. */
function TeacherChoice({ value, partner, youTeach, youLearn, onChange }: { value: "me" | "them"; partner: string; youTeach: string | null; youLearn: string | null; onChange: (value: "me" | "them") => void }) {
  const options = [
    { value: "me" as const, title: "I teach", detail: youTeach ?? "Your skill" },
    { value: "them" as const, title: `${partner} teaches`, detail: youLearn ?? "Their skill" },
  ];
  return (
    <div className="grid grid-cols-2 gap-2" role="radiogroup">
      {options.map((option) => (
        <button
          aria-checked={value === option.value}
          className={cn("grid rounded-xl border-2 px-3 py-2.5 text-left transition-colors duration-150", value === option.value ? "border-(--primary-solid) bg-(--primary-soft)" : "border-(--line) hover:border-(--primary-soft-line)")}
          key={option.value}
          onClick={() => onChange(option.value)}
          role="radio"
          type="button"
        >
          <strong className="text-sm">{option.title}</strong>
          <small className="truncate text-[13px] text-(--text-muted)">{option.detail}</small>
        </button>
      ))}
    </div>
  );
}

/** Propose a session in one of your swaps, or a new time for an existing one. */
export function ScheduleForm({ partners, initial, onClose, onSubmit }: { partners: SessionPartner[]; initial: SessionItem | null; onClose: () => void; onSubmit: (values: ScheduleValues) => Promise<void> }) {
  // A new session starts in 10 minutes; a new time for an old one starts from its time.
  const [when, setWhen] = useState<{ value: number; choice: WhenChoice }>(() => (initial && startOf(initial) > Date.now() ? { value: startOf(initial), choice: "custom" } : { value: timeFor("soon"), choice: "soon" }));
  // Picked per skill swap: two people can run several, each with its own plan.
  const [swapId, setSwapId] = useState(initial?.swapRequestId ?? partners.find((item) => !item.paused)?.swapRequestId ?? partners[0]?.swapRequestId ?? "");
  const [teacher, setTeacher] = useState<"me" | "them">(initial ? (initial.youTeach ? "me" : "them") : "me");
  const [topic, setTopic] = useState(initial?.topic ?? "");
  const [minutes, setMinutes] = useState<number>(initial?.minutes ?? 60);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const partner = partners.find((item) => item.swapRequestId === swapId);
  const conversationId = initial?.conversationId ?? partner?.conversationId ?? "";
  const partnerFirst = partner ? first(partner.person.name) : initial ? first(initial.partner.name) : "them";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!conversationId || !swapId) return setError("Choose who the session is with.");
    if (partner?.paused) return setError("That swap is paused. Resume it from the chat to book sessions.");
    if (!topic.trim()) return setError("Add a topic, so your partner knows what to prepare.");
    // A quick choice made a while ago may have passed: move it forward again.
    const startsAt = when.choice === "custom" ? when.value : Math.max(when.value, timeFor(when.choice));
    if (startsAt < Date.now()) return setError("That time has passed. Choose a time in the future.");
    setSaving(true);
    setError("");
    try {
      await onSubmit({ conversationId, swapRequestId: swapId, teacher, topic: topic.trim(), startsAt: new Date(startsAt).toISOString(), minutes, note: note.trim() });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "The session couldn't be proposed.");
    } finally {
      setSaving(false);
    }
  }

  if (!partners.length && !initial) {
    return (
      <div className="grid gap-4">
        <p className="text-sm text-(--text-muted)">Sessions are planned inside a swap. Find a match and start a swap first.</p>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose} type="button" variant="outline">Close</Button>
          <Button asChild><Link href="/matches">Find matches</Link></Button>
        </div>
      </div>
    );
  }

  let step = 0;
  return (
    <form className="grid gap-5" onSubmit={(event) => void submit(event)}>
      {error && <p className="rounded-lg bg-(--danger-soft) px-3 py-2 text-[13px] text-(--danger)">{error}</p>}

      {!initial && (
        <Part step={++step} title="Who with">
          <div className="grid max-h-48 gap-1.5 overflow-y-auto" role="radiogroup">
            {partners.map((item) => {
              const active = item.swapRequestId === swapId;
              return (
                <button
                  aria-checked={active}
                  className={cn("flex items-center gap-3 rounded-xl border-2 p-2.5 text-left transition-colors duration-150", active ? "border-(--primary-solid) bg-(--primary-soft)" : "border-(--line) hover:border-(--primary-soft-line)")}
                  key={item.swapRequestId}
                  onClick={() => setSwapId(item.swapRequestId)}
                  role="radio"
                  type="button"
                >
                  <Avatar initials={item.person.initials} size="sm" url={item.person.avatarUrl} />
                  <span className="grid min-w-0 flex-1">
                    <strong className="truncate text-sm">{item.person.name}</strong>
                    {item.youTeach && item.youLearn && <small className="truncate text-[13px] text-(--text-muted)">{item.youTeach} ⇄ {item.youLearn}{item.paused ? " · paused" : ""}</small>}
                  </span>
                  {active && <Check className="shrink-0 text-(--primary-text)" size={17} />}
                </button>
              );
            })}
          </div>
        </Part>
      )}

      <Part step={++step} title="What you'll cover">
        <TeacherChoice onChange={setTeacher} partner={partnerFirst} value={teacher} youLearn={partner?.youLearn ?? null} youTeach={partner?.youTeach ?? null} />
        <Input aria-label="Topic" className="h-11" maxLength={120} onChange={(event) => setTopic(event.target.value)} placeholder="Topic, for example: React hooks" value={topic} />
      </Part>

      <Part step={++step} title="When">
        <WhenPicker choice={when.choice} onChange={(value, choice) => setWhen({ value, choice })} value={when.value} />
      </Part>

      <Part step={++step} title="How long">
        <LengthChips format={lengthText} onChange={setMinutes} options={MEETING_LENGTHS} value={minutes} />
      </Part>

      <label className="grid gap-1.5 text-[13px] font-semibold text-(--text-muted)">
        Note for {partnerFirst} (optional)
        <textarea className="min-h-18 rounded-xl border border-(--line) bg-(--surface) px-3 py-2 text-sm font-normal text-(--text) outline-none focus:ring-2 focus:ring-(--primary-solid)" maxLength={500} onChange={(event) => setNote(event.target.value)} placeholder="What to prepare, or a link to share" value={note} />
      </label>

      {initial && <p className="text-xs text-(--text-muted)">The current time is cancelled once the new one is sent.</p>}
      <div className="flex justify-end gap-2 border-t border-(--line) pt-4">
        <Button onClick={onClose} type="button" variant="outline">Cancel</Button>
        <Button disabled={saving} type="submit">{saving ? <Loader2 className="animate-spin" size={15} /> : <CalendarPlus size={15} />} {initial ? "Propose new time" : `Send to ${partnerFirst}`}</Button>
      </div>
    </form>
  );
}
