"use client";

import { CalendarPlus, Check, Eye, EyeOff, GraduationCap, Sparkles } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { profileCompleteness } from "@/shared/account/completeness";
import { cn } from "@/lib/utils";
import { useAppUser } from "@/shared/auth/app-user-context";
import { Chip, Panel } from "@/shared/ui/page-parts";
import { hours, setupSteps, type Overview } from "./overview";

const when = (value: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));

/** The next confirmed sessions, or a way to book one. */
export function UpNext({ upcoming }: { upcoming: Overview["upcoming"] }) {
  return (
    <Panel action={<Link className="text-sm font-semibold text-(--primary-text) hover:underline" href="/sessions">All sessions</Link>} title="Up next">
      {upcoming.length === 0 ? (
        <div className="grid justify-items-center gap-2 py-4 text-center">
          <span className="grid size-14 place-items-center rounded-xl bg-(--primary-soft) text-(--on-primary-soft)"><CalendarPlus size={24} /></span>
          <strong className="mt-1 font-heading text-base">No sessions booked</strong>
          <p className="text-sm text-(--text-muted)">Propose a time from one of your swap chats.</p>
          <Button asChild className="mt-2"><Link href="/messages">Open chats</Link></Button>
        </div>
      ) : (
        <ul className="grid gap-2">
          {upcoming.map((session) => (
            <li className="flex items-center gap-3 rounded-xl border border-(--line) p-3" key={session.id}>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-(--primary-soft) text-(--on-primary-soft)">{session.youTeach ? <Sparkles size={17} /> : <GraduationCap size={17} />}</span>
              <span className="grid min-w-0 flex-1">
                <strong className="truncate text-sm">{session.topic}</strong>
                <small className="text-[13px] text-(--text-muted)">{session.youTeach ? "You teach" : "You learn from"} {session.partner} · {when(session.startsAt)}</small>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/** Your posts as a short table: what, which way, and whether others see it. */
export function MySkillsTable({ listings }: { listings: Overview["listings"] }) {
  const rows = listings.slice(0, 5);
  return (
    <Panel action={<Link className="text-sm font-semibold text-(--primary-text) hover:underline" href="/skills">View all</Link>} description="What you share, and what you want to grow." title="My skills">
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-(--text-muted)">No posts yet. <Link className="font-semibold text-(--primary-text) hover:underline" href="/skills/new">Create your first one</Link>.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="text-xs font-semibold tracking-wider text-(--text-subtle) uppercase">
            <tr className="border-b border-(--line)"><th className="pb-2 font-semibold">Skill</th><th className="pb-2 font-semibold">Role</th><th className="pb-2 text-right font-semibold">Shown</th></tr>
          </thead>
          <tbody>
            {rows.map((item) => (
              <tr className="border-b border-(--line) last:border-0" key={item.id}>
                <td className="py-3">
                  <Link className="font-semibold hover:text-(--primary-text)" href={`/skills/${item.id}`}>{item.skillName}</Link>
                  <p className="text-[13px] text-(--text-muted)">{item.type === "teach" ? `${item.stats.demand} want this` : item.category}</p>
                </td>
                <td className="py-3"><Chip tone={item.type === "teach" ? "brand" : "neutral"}>{item.type === "teach" ? "Can teach" : "Wants to learn"}</Chip></td>
                <td className="py-3 text-right">
                  {item.visibility === "public" ? <Eye aria-label="Shown to others" className="ml-auto text-(--success)" size={17} /> : <EyeOff aria-label="Hidden" className="ml-auto text-(--text-subtle)" size={17} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Panel>
  );
}

function Ring({ percent, label, note }: { percent: number; label: string; note: string }) {
  const radius = 30;
  const length = 2 * Math.PI * radius;
  return (
    <div className="grid justify-items-center gap-1 text-center">
      <span className="relative size-20">
        <svg aria-hidden className="size-full -rotate-90" viewBox="0 0 72 72">
          <circle className="stroke-(--surface-3)" cx="36" cy="36" fill="none" r={radius} strokeWidth="6" />
          <circle className="stroke-(--primary-solid) transition-[stroke-dashoffset] duration-700" cx="36" cy="36" fill="none" r={radius} strokeDasharray={length} strokeDashoffset={length * (1 - percent / 100)} strokeLinecap="round" strokeWidth="6" />
        </svg>
        <span aria-label={`${label}: ${percent}%`} className="absolute inset-0 grid place-items-center font-heading text-base font-semibold tabular-nums">{percent}%</span>
      </span>
      <strong className="text-sm">{label}</strong>
      <small className="text-xs text-(--text-muted)">{note}</small>
    </div>
  );
}

/** Profile, plan goals and Trust Score, as three rings. */
export function ProgressPanel({ totals }: { totals: Overview["totals"] }) {
  const user = useAppUser();
  const profile = profileCompleteness({ name: user.name, avatarUrl: user.avatarUrl, headline: user.headline, location: user.location, bio: user.bio });
  const goals = totals.goalsTotal ? Math.round((totals.goalsDone / totals.goalsTotal) * 100) : 0;

  return (
    <Panel description="Where you stand right now." href="/account/profile" title="Your progress">
      <div className="grid grid-cols-3 gap-2">
        <Ring label="Profile" note={`${profile.items.length - profile.missing.length} of ${profile.items.length} done`} percent={profile.percent} />
        <Ring label="Swap goals" note={`${totals.goalsDone} of ${totals.goalsTotal} done`} percent={goals} />
        <Ring label="Trust" note="Grows with sessions" percent={Math.round(totals.trust)} />
      </div>
    </Panel>
  );
}

/** Minutes taught and learned in completed sessions. */
export function GiveAndTake({ totals }: { totals: Overview["totals"] }) {
  const max = Math.max(1, totals.taughtMinutes, totals.learnedMinutes);
  const rows = [
    { label: "You taught", minutes: totals.taughtMinutes, className: "bg-(--primary-solid)" },
    { label: "You learned", minutes: totals.learnedMinutes, className: "bg-(--primary-soft-line)" },
  ];
  const note = totals.taughtMinutes + totals.learnedMinutes === 0 ? "Complete a session to start the count." : totals.taughtMinutes >= totals.learnedMinutes ? "You've given at least as much as you've taken. Nice." : "You've learned more than you've taught so far.";

  return (
    <Panel description="From completed sessions." href="/sessions" title="Give and take">
      <div className="grid gap-4">
        {rows.map((row) => (
          <div key={row.label}>
            <p className="mb-1.5 flex justify-between text-sm"><span className="font-semibold">{row.label}</span><span className="font-semibold text-(--primary-text) tabular-nums">{hours(row.minutes)}</span></p>
            <div className="h-2 overflow-hidden rounded-full bg-(--surface-2)"><span className={`block h-full rounded-full transition-[width] duration-700 ${row.className}`} style={{ width: `${(row.minutes / max) * 100}%` }} /></div>
          </div>
        ))}
        <p className="text-[13px] text-(--text-muted)">{note}</p>
      </div>
    </Panel>
  );
}

/** The welcome checklist, until every step is done. */
export function SetupPanel({ checklist }: { checklist: Overview["checklist"] }) {
  const steps = setupSteps(checklist);
  const next = steps.findIndex((step) => !step.done);
  if (next === -1) return null;

  return (
    <Panel description={`${steps.filter((step) => step.done).length} of ${steps.length} done`} id="setup" title="Finish setting up">
      <ul className="grid gap-1">
        {steps.map((step, index) => (
          <li className={cn("flex items-center gap-3 rounded-xl px-2 py-2", index === next && "bg-(--primary-soft)")} key={step.title}>
            <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border text-[11px] font-semibold", step.done ? "border-transparent bg-(--primary-solid) text-(--on-primary)" : "border-(--line-strong) text-(--text-muted)")}>
              {step.done ? <Check size={13} strokeWidth={3} /> : index + 1}
            </span>
            <span className={cn("min-w-0 flex-1 text-sm", step.done ? "text-(--text-subtle) line-through" : "font-semibold")}>{step.title}</span>
            {!step.done && (
              <Button asChild size="xs" variant={index === next ? "default" : "outline"}>
                <Link href={step.href}>{step.action}</Link>
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
