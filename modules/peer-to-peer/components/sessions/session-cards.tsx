"use client";

import { CalendarDays, Check, Clock3, GraduationCap, Sparkles, Target, Timer, Video, X } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";

import { Avatar, Badge } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type SessionItem } from "@/shared/video-call/types";
import { Card } from "@/shared/ui/page-parts";
import { STATUS, canJoin, countdown, dayHeading, dayKey, endOf, first, lengthText, startOf, statusOf, timeText } from "./session-helpers";

export function RoleTag({ youTeach }: { youTeach: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold", youTeach ? "bg-(--primary-soft) text-(--on-primary-soft)" : "bg-(--info-soft) text-(--info)")}>
      {youTeach ? <Sparkles size={11} /> : <GraduationCap size={11} />} {youTeach ? "You teach" : "You learn"}
    </span>
  );
}

/** The very next session, big, with a live countdown and the join button. */
export function NextSessionCard({ session, now, onOpen }: { session: SessionItem; now: number; onOpen: () => void }) {
  const untilStart = startOf(session) - now;
  const live = untilStart <= 0 && now < endOf(session);
  const joinable = canJoin(session, now);
  const progress = live ? Math.min(100, ((now - startOf(session)) / (session.minutes * 60_000)) * 100) : 0;

  return (
    <Card className="relative overflow-hidden">
      <span aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_120%_at_100%_0%,var(--primary-soft),transparent_60%)]" />
      <div className="relative grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {live ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-(--danger-soft) px-2.5 py-0.5 text-xs font-semibold text-(--danger)"><span className="size-2 animate-pulse rounded-full bg-(--danger)" /> Live now</span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-(--surface-2) px-2.5 py-0.5 text-xs font-semibold text-(--text-muted)"><Timer size={12} /> Next session</span>
            )}
            <RoleTag youTeach={session.youTeach} />
          </div>
          <h2 className="mt-3 font-heading text-[clamp(1.35rem,2.4vw,1.75rem)] leading-tight font-semibold">{session.topic}</h2>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-(--text-muted)">
            <span className="flex items-center gap-2">
              <Avatar initials={session.partner.initials} size="sm" url={session.partner.avatarUrl} />
              <span>with <strong className="font-semibold text-(--text)">{session.partner.name}</strong></span>
            </span>
            <span className="flex items-center gap-1.5"><CalendarDays size={14} /> {dayHeading(startOf(session), now)}, {timeText(session.startsAt)}</span>
            <span className="flex items-center gap-1.5"><Clock3 size={14} /> {lengthText(session.minutes)}</span>
          </div>
          {live && (
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-(--surface-3)">
              <span className="block h-full rounded-full bg-(--primary-solid) transition-[width] duration-1000" style={{ width: `${progress}%` }} />
            </div>
          )}
        </div>

        <div className="grid justify-items-start gap-3 lg:justify-items-end">
          <p className="font-heading text-3xl font-semibold tabular-nums">{live ? "Started" : countdown(untilStart)}</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={onOpen} type="button" variant="outline">Details</Button>
            {joinable ? (
              <Button asChild><Link href={`/call/${session.id}`}><Video size={16} /> Join call</Link></Button>
            ) : (
              <Button disabled type="button" variant="outline"><Video size={16} /> Join call</Button>
            )}
          </div>
          {!joinable && <small className="text-xs text-(--text-subtle)">You can join 10 minutes before it starts.</small>}
        </div>
      </div>
    </Card>
  );
}

/** Seven days from today, with a dot for each day that has sessions. */
export function WeekStrip({ sessions, now, selected, onSelect }: { sessions: SessionItem[]; now: number; selected: string | null; onSelect: (day: string | null) => void }) {
  const days = Array.from({ length: 7 }, (_, index) => now + index * 86_400_000);
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {days.map((time) => {
        const key = dayKey(time);
        const count = sessions.filter((session) => dayKey(startOf(session)) === key).length;
        const active = selected === key;
        const date = new Date(time);
        return (
          <button
            aria-label={`${date.toDateString()}, ${count} ${count === 1 ? "session" : "sessions"}`}
            aria-pressed={active}
            className={cn("grid justify-items-center gap-1 rounded-xl border py-2.5 transition-colors duration-150", active ? "border-(--primary-solid) bg-(--primary-soft)" : "border-(--line) bg-(--surface) hover:bg-(--surface-2)")}
            key={key}
            onClick={() => onSelect(active ? null : key)}
            type="button"
          >
            <span className="text-[11px] font-semibold text-(--text-subtle) uppercase">{date.toLocaleDateString("en-GB", { weekday: "short" })}</span>
            <span className="font-heading text-lg leading-none font-semibold tabular-nums">{date.getDate()}</span>
            <span className="flex h-1.5 gap-0.5">
              {Array.from({ length: Math.min(count, 3) }, (_, index) => <span className="size-1.5 rounded-full bg-(--primary-solid)" key={index} />)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function SessionRow({ session, now, onOpen, onRespond }: { session: SessionItem; now: number; onOpen: () => void; onRespond: (accept: boolean) => void }) {
  const needsReply = session.open && session.status === "proposed" && !session.proposedByMe && now < endOf(session);
  const status = STATUS[statusOf(session, now)];

  return (
    <motion.li animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} initial={{ opacity: 0, y: 6 }} layout="position" transition={{ duration: 0.2 }}>
      <div className="group flex flex-wrap items-center gap-4 rounded-xl border border-(--line) bg-(--surface) p-3.5 shadow-(--shadow-sm) transition duration-200 hover:border-(--line-strong) hover:shadow-(--shadow-md) sm:flex-nowrap">
        <button className="grid w-16 shrink-0 justify-items-center rounded-lg bg-(--surface-2) py-2" onClick={onOpen} type="button">
          <span className="font-heading text-base font-semibold tabular-nums">{timeText(session.startsAt)}</span>
          <span className="text-[11px] text-(--text-subtle)">{lengthText(session.minutes)}</span>
        </button>

        <button className="grid min-w-0 flex-1 gap-1 text-left" onClick={onOpen} type="button">
          <span className="flex flex-wrap items-center gap-2">
            <strong className="truncate text-sm font-semibold group-hover:underline">{session.topic}</strong>
            <RoleTag youTeach={session.youTeach} />
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-(--text-muted)">
            <span className="flex items-center gap-1.5"><Avatar initials={session.partner.initials} size="sm" url={session.partner.avatarUrl} /> {session.partner.name}</span>
            {session.goals.length > 0 && <span className="flex items-center gap-1"><Target size={12} /> {session.goals.filter((goal) => goal.done).length}/{session.goals.length} goals</span>}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-2">
          {needsReply ? (
            <>
              <Button onClick={() => onRespond(false)} size="sm" type="button" variant="outline"><X size={14} /> Decline</Button>
              <Button onClick={() => onRespond(true)} size="sm" type="button"><Check size={14} /> Accept</Button>
            </>
          ) : canJoin(session, now) ? (
            <Button asChild size="sm"><Link href={`/call/${session.id}`}><Video size={14} /> Join</Link></Button>
          ) : (
            <Badge tone={status.tone}>{session.status === "proposed" && session.proposedByMe ? `Waiting for ${first(session.partner.name)}` : status.label}</Badge>
          )}
        </div>
      </div>
    </motion.li>
  );
}
