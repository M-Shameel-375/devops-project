"use client";

import { Check, CheckCircle2, ChevronDown, GraduationCap, Plus, Scale, Sparkles, Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMinutes, planProgress, type RoomGoal, type RoomMeeting, type Side } from "@/modules/peer-to-peer/lib/swap-room";
import { cn } from "@/lib/utils";
import type { SwapRoomApi } from "../use-swap-room";
import { ProgressRing, RoomInfo, Section, first } from "./room-shared";

function GoalItem({ goal, api, upNext, canEdit }: { goal: RoomGoal; api: SwapRoomApi; upNext: boolean; canEdit: boolean }) {
  return (
    <li className="group flex items-start gap-1">
      <label className={cn("flex min-w-0 flex-1 items-start gap-2.5 rounded-md p-1.5 transition-colors duration-150", canEdit && "cursor-pointer hover:bg-(--surface-2)")}>
        <input checked={goal.done} className="peer sr-only" disabled={!canEdit} onChange={() => void api.toggleGoal(goal.id, !goal.done)} type="checkbox" />
        <span className={cn("mt-px grid size-4.5 shrink-0 place-items-center rounded border transition-colors duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-(--primary-solid)", goal.done ? "border-transparent bg-(--primary-solid) text-(--on-primary)" : "border-(--line-strong)")}>
          {goal.done && <Check size={12} strokeWidth={3.5} />}
        </span>
        <span className={cn("min-w-0 text-[13px] leading-snug wrap-anywhere", goal.done ? "text-(--text-subtle) line-through" : "font-medium")}>
          {goal.title}
          {upNext && <span className="ml-1.5 inline-block rounded bg-(--primary-soft) px-1 py-px text-[11px] font-semibold text-(--on-primary-soft)">Up next</span>}
        </span>
      </label>
      {canEdit && (
        <Button aria-label={`Remove ${goal.title}`} className="opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100" onClick={() => void api.removeGoal(goal.id)} size="icon-xs" type="button" variant="ghost">
          <Trash2 size={13} />
        </Button>
      )}
    </li>
  );
}

function GoalSection({ info, teacher, api }: { info: RoomInfo; teacher: Side; api: SwapRoomApi }) {
  const [title, setTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const goals = (api.room?.goals ?? []).filter((goal) => goal.teacher === teacher);
  const open = goals.filter((goal) => !goal.done);
  const done = goals.filter((goal) => goal.done);
  const skill = teacher === "me" ? info.youTeach : info.youLearn;

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;

    void api.addGoal(teacher, title.trim());
    setTitle("");
  }

  return (
    <Section icon={teacher === "me" ? Sparkles : GraduationCap} meta={`${done.length}/${goals.length}`} subtitle={skill} title={teacher === "me" ? `You teach ${first(info.partnerName)}` : `${first(info.partnerName)} teaches you`}>
      <div className="h-1 overflow-hidden rounded-full bg-(--surface-3)">
        <span className="block h-full rounded-full bg-(--primary-solid) transition-[width] duration-500 ease-smooth" style={{ width: `${goals.length ? (done.length / goals.length) * 100 : 0}%` }} />
      </div>

      {open.length > 0 && <ul className="mt-2 grid gap-0.5">{open.map((goal, index) => <GoalItem api={api} canEdit={info.open} goal={goal} key={goal.id} upNext={index === 0} />)}</ul>}
      {goals.length > 0 && open.length === 0 && <p className="mt-2 flex items-center gap-1.5 text-[13px] font-medium text-(--primary-text)"><CheckCircle2 size={14} /> All goals done</p>}

      {done.length > 0 && (
        <div className="mt-1.5">
          <button aria-expanded={showDone} className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-xs font-semibold text-(--text-muted) transition-colors duration-150 hover:text-(--text)" onClick={() => setShowDone((value) => !value)} type="button">
            <ChevronDown className={cn("transition-transform duration-200", showDone && "rotate-180")} size={13} /> {done.length} completed
          </button>
          {showDone && <ul className="grid animate-in gap-0.5 duration-200 fade-in">{done.map((goal) => <GoalItem api={api} canEdit={info.open} goal={goal} key={goal.id} upNext={false} />)}</ul>}
        </div>
      )}

      {info.open && (
        <div className="mt-2 border-t border-(--line) pt-2">
          {adding ? (
            <form className="flex animate-in items-center gap-1 duration-150 fade-in" onSubmit={handleAdd}>
              <Input aria-label="New goal" autoFocus className="h-8 text-[13px]" maxLength={120} onChange={(event) => setTitle(event.target.value)} placeholder="What should be covered?" value={title} />
              <Button aria-label="Save goal" disabled={!title.trim()} size="icon-sm" type="submit"><Check size={15} /></Button>
              <Button aria-label="Stop adding" onClick={() => { setAdding(false); setTitle(""); }} size="icon-sm" type="button" variant="ghost"><X size={15} /></Button>
            </form>
          ) : (
            <button className="inline-flex items-center gap-1.5 rounded px-1.5 py-1 text-[13px] font-semibold text-(--primary-text) hover:underline" onClick={() => setAdding(true)} type="button"><Plus size={14} /> Add a goal</button>
          )}
        </div>
      )}
    </Section>
  );
}

function BalanceSection({ meetings }: { meetings: RoomMeeting[] }) {
  const total = (teacher: Side) => meetings.filter((meeting) => meeting.status === "completed" && meeting.teacher === teacher).reduce((sum, meeting) => sum + meeting.minutes, 0);
  const taught = total("me");
  const learned = total("them");
  const all = taught + learned;

  return (
    <Section defaultOpen={false} icon={Scale} meta={all ? formatMinutes(all) : undefined} title="Swap balance">
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-(--surface-3)">
        {all > 0 && (
          <>
            <span className="bg-(--primary-solid) transition-[width] duration-500 ease-smooth" style={{ width: `${(taught / all) * 100}%` }} />
            <span className="flex-1 bg-(--text-subtle)" />
          </>
        )}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 text-center">
        <span className="rounded-lg bg-(--surface-2) p-2"><strong className="block text-sm font-semibold">{formatMinutes(taught)}</strong><small className="text-xs text-(--text-muted)">You taught</small></span>
        <span className="rounded-lg bg-(--surface-2) p-2"><strong className="block text-sm font-semibold">{formatMinutes(learned)}</strong><small className="text-xs text-(--text-muted)">You learned</small></span>
      </div>
    </Section>
  );
}

export function PlanTab({ info, api }: { info: RoomInfo; api: SwapRoomApi }) {
  const { done, total, percent } = planProgress(api.room?.goals ?? []);

  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-3.5 rounded-xl border border-(--line) bg-(--surface) p-3 shadow-(--shadow-sm)">
        <ProgressRing percent={percent} size={58} />
        <span className="grid min-w-0">
          <strong className="text-sm font-semibold">{total === 0 ? "No goals yet" : percent === 100 ? "Plan complete" : "Overall progress"}</strong>
          {total > 0 && <small className="text-[13px] text-(--text-muted)">{done} of {total} goals done</small>}
        </span>
      </div>
      <GoalSection api={api} info={info} teacher="me" />
      <GoalSection api={api} info={info} teacher="them" />
      <BalanceSection meetings={api.room?.meetings ?? []} />
    </div>
  );
}
