"use client";

import { CalendarClock, CalendarDays, CalendarX2, Check, Clock3, Download, MessagesSquare, Star, Target, Video, X } from "lucide-react";
import Link from "next/link";

import { Avatar, Badge } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type SessionItem } from "@/shared/video-call/types";
import { STATUS, canJoin, dayHeading, downloadIcs, endOf, lengthText, startOf, statusOf, timeText } from "./session-helpers";
import { RoleTag } from "./session-cards";

export function SessionDetails({ session, now, onToggleGoal, onCancel, onRespond, onReschedule }: { session: SessionItem; now: number; onToggleGoal: (goalId: string, done: boolean) => void; onCancel: () => void; onRespond: (accept: boolean) => void; onReschedule: () => void }) {
  const upcoming = session.open && (session.status === "confirmed" || session.status === "proposed") && now < endOf(session);
  const needsReply = upcoming && session.status === "proposed" && !session.proposedByMe;
  const status = STATUS[statusOf(session, now)];
  const done = session.goals.filter((goal) => goal.done).length;
  const past = now >= endOf(session);

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-(--line) p-5 pr-14">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={status.tone}>{status.label}</Badge>
          <RoleTag youTeach={session.youTeach} />
        </div>
        <h2 className="mt-2.5 font-heading text-xl leading-tight font-semibold">{session.topic}</h2>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-(--text-muted)">
          <span className="flex items-center gap-1.5"><CalendarDays size={13} /> {dayHeading(startOf(session), now)}, {timeText(session.startsAt)} to {timeText(endOf(session))}</span>
          <span className="flex items-center gap-1.5"><Clock3 size={13} /> {lengthText(session.minutes)}</span>
        </p>
      </header>

      <div className="grid flex-1 content-start gap-5 overflow-y-auto p-5">
        <section className="flex items-center gap-3 rounded-xl border border-(--line) p-3">
          <span className="relative"><Avatar initials={session.partner.initials} url={session.partner.avatarUrl} />{session.partner.online && <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-(--surface) bg-(--success)" />}</span>
          <span className="grid min-w-0 flex-1">
            <strong className="truncate text-sm font-semibold">{session.partner.name}</strong>
            {session.partner.headline && <small className="truncate text-[13px] text-(--text-muted)">{session.partner.headline}</small>}
          </span>
          <Button asChild size="sm" variant="ghost"><Link href={`/messages?room=${session.conversationId}`}><MessagesSquare size={14} /> Message</Link></Button>
        </section>

        <section>
          <h3 className="mb-2 flex items-center justify-between text-[13px] font-semibold">
            <span className="flex items-center gap-1.5"><Target className="text-(--primary-text)" size={14} /> {session.youTeach ? "What you're teaching" : "What you're learning"}</span>
            {session.goals.length > 0 && <span className="text-xs font-semibold text-(--text-muted) tabular-nums">{done}/{session.goals.length} done</span>}
          </h3>
          {session.goals.length ? (
            <ul className="grid gap-1">
              {session.goals.map((goal) => (
                <li key={goal.id}>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors duration-150 hover:bg-(--surface-2)">
                    <input checked={goal.done} className="size-4 accent-(--primary-solid)" disabled={!session.open} onChange={() => onToggleGoal(goal.id, !goal.done)} type="checkbox" />
                    <span className={cn(goal.done && "text-(--text-subtle) line-through")}>{goal.title}</span>
                  </label>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-(--text-muted)">No goals yet. Add them in the swap chat&apos;s plan.</p>
          )}
        </section>

        {session.note && (
          <section>
            <h3 className="mb-1.5 text-[13px] font-semibold">Note</h3>
            <p className="rounded-xl bg-(--surface-2) p-3 text-sm whitespace-pre-line text-(--text-muted)">{session.note}</p>
          </section>
        )}

        {past && session.status !== "cancelled" && session.status !== "declined" && (
          <section className="flex items-center gap-3 rounded-xl border border-(--line) p-3 text-[13px]">
            <Star className="shrink-0 text-(--warning)" size={18} />
            <span className="flex-1">Reviews live in the swap chat, after a completed session.</span>
            <Button asChild size="sm" variant="outline"><Link href={`/messages?room=${session.conversationId}`}>Open chat</Link></Button>
          </section>
        )}
      </div>

      <footer className="grid gap-2 border-t border-(--line) p-4">
        {needsReply && (
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => onRespond(false)} type="button" variant="outline"><X size={15} /> Decline</Button>
            <Button onClick={() => onRespond(true)} type="button"><Check size={15} /> Accept</Button>
          </div>
        )}
        {canJoin(session, now) && <Button asChild><Link href={`/call/${session.id}`}><Video size={16} /> Join call</Link></Button>}
        {upcoming && (
          <div className="flex flex-wrap gap-2">
            <Button className="flex-1" onClick={() => downloadIcs(session)} size="sm" type="button" variant="outline"><Download size={14} /> Add to calendar</Button>
            <Button className="flex-1" onClick={onReschedule} size="sm" type="button" variant="outline"><CalendarClock size={14} /> Reschedule</Button>
            <Button className="flex-1" onClick={onCancel} size="sm" type="button" variant="ghost"><CalendarX2 size={14} /> Cancel</Button>
          </div>
        )}
      </footer>
    </div>
  );
}
