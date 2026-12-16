"use client";

import { useState, type FormEvent } from "react";

import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMinutes, MEETING_LENGTHS, type RoomGoal, type Side } from "@/modules/peer-to-peer/lib/swap-room";
import type { NewMeeting } from "../use-swap-room";
import { LengthChips, timeFor, WhenPicker, type WhenChoice } from "../../sessions/when-picker";
import { RoomInfo, first } from "./room-shared";

const LENGTH_LABELS = new Map<number, string>(MEETING_LENGTHS.map((value) => [value, formatMinutes(value).replace("m", " min").replace("h", " hr")]));

export function ScheduleForm({ info, goals, onClose, onSubmit }: { info: RoomInfo; goals: RoomGoal[]; onClose: () => void; onSubmit: (meeting: NewMeeting) => Promise<boolean> }) {
  const partner = first(info.partnerName);
  const [teacher, setTeacher] = useState<Side>("me");
  const topics = goals.filter((goal) => goal.teacher === teacher && !goal.done).map((goal) => goal.title);
  const [topic, setTopic] = useState(topics[0] ?? "");
  // Starts in 10 minutes, never a random hour.
  const [when, setWhen] = useState<{ value: number; choice: WhenChoice }>(() => ({ value: timeFor("soon"), choice: "soon" }));
  const [minutes, setMinutes] = useState(60);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const label = "grid gap-1 text-[13px] font-semibold text-(--text-muted)";

  function handleTeacher(value: string) {
    const next = value as Side;
    setTeacher(next);
    setTopic(goals.find((goal) => goal.teacher === next && !goal.done)?.title ?? "");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!topic.trim()) return;
    // A quick choice made a while ago may have passed: move it forward again.
    const startsAt = when.choice === "custom" ? when.value : Math.max(when.value, timeFor(when.choice));
    setSaving(true);
    const done = await onSubmit({ teacher, topic: topic.trim(), startsAt: new Date(startsAt).toISOString(), minutes, note: note.trim() || undefined });
    setSaving(false);
    if (done) onClose();
  }

  return (
    <form className="grid gap-4" onSubmit={(event) => void handleSubmit(event)}>
      <Select label="Who teaches in this session?" onChange={handleTeacher} options={[{ value: "me", label: `You teach ${info.youTeach ?? ""}`.trim() }, { value: "them", label: `${partner} teaches ${info.youLearn ?? ""}`.trim() }]} value={teacher} />
      <label className={label}>
        What will you cover?
        <Input className="h-10 font-normal text-(--text)" list="session-topics" maxLength={120} onChange={(event) => setTopic(event.target.value)} placeholder="Pick a goal or type a topic" required value={topic} />
        <datalist id="session-topics">{topics.map((item) => <option key={item} value={item} />)}</datalist>
      </label>
      <div className={label}>
        When
        <WhenPicker choice={when.choice} onChange={(value, choice) => setWhen({ value, choice })} value={when.value} />
      </div>
      <div className={label}>
        How long
        <LengthChips format={(value) => LENGTH_LABELS.get(value) ?? `${value} min`} onChange={setMinutes} options={MEETING_LENGTHS} value={minutes} />
      </div>
      <label className={label}>
        Note (optional)
        <Input className="h-10 font-normal text-(--text)" maxLength={500} onChange={(event) => setNote(event.target.value)} placeholder="For example: bring your laptop with VS Code ready" value={note} />
      </label>
      <p className="text-xs text-(--text-subtle)">Times are in your timezone. {partner} can accept or decline.</p>
      <div className="flex justify-end gap-2">
        <Button onClick={onClose} type="button" variant="outline">Cancel</Button>
        <Button disabled={saving || !topic.trim()} type="submit">{saving ? "Sending" : `Send to ${partner}`}</Button>
      </div>
    </form>
  );
}
