"use client";

import { ArrowLeftRight, Info } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PersonAvatar } from "@/modules/peer-to-peer/components/people/person-bits";
import type { SwapMatch } from "@/modules/peer-to-peer/lib/swaps";
import { Chip, RatingText } from "@/shared/ui/page-parts";

const PAIR_LABELS = { sent: "Request sent", received: "They asked you", active: "Swapping" } as const;

const names = (skills: SwapMatch["youTeach"]) => (skills.length ? skills.map((skill) => skill.name).join(", ") : "Nothing yet");

/** Room the breakdown needs, so it can open on whichever side has space. */
const POPOVER_HEIGHT = 190;
const POPOVER_WIDTH = 256;

/** The score, with what it is made of on tap. It opens above or below, and never off the screen. */
function Score({ match, size }: { match: SwapMatch; size: "lg" | "md" | "sm" }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [place, setPlace] = useState({ above: false, right: false });

  // Closes when you tap anywhere else.
  useEffect(() => {
    function close(event: PointerEvent) {
      const element = ref.current;
      if (element?.open && !element.contains(event.target as Node)) element.open = false;
    }
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  function handleToggle() {
    const element = ref.current;
    if (!element?.open) return;
    const box = element.getBoundingClientRect();
    setPlace({
      above: window.innerHeight - box.bottom < POPOVER_HEIGHT + 16 && box.top > POPOVER_HEIGHT + 16,
      right: box.left + POPOVER_WIDTH > window.innerWidth - 12,
    });
  }

  return (
    <details className="group relative" onToggle={handleToggle} ref={ref}>
      <summary className="flex cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
        <span className={cn("font-heading font-semibold text-(--success) tabular-nums", size === "lg" ? "text-4xl" : size === "md" ? "text-2xl" : "text-xl")}>{match.score}%</span>
        <span className={cn("grid text-xs leading-tight text-(--text-muted)", size === "sm" && "text-[11px]")}>{size === "sm" ? "match" : "Match score"}<span className="inline-flex items-center gap-0.5 font-semibold text-(--primary-text)"><Info size={11} /> why?</span></span>
      </summary>
      <ul className={cn("absolute z-30 grid w-64 animate-in gap-2 rounded-xl border border-(--line) bg-(--surface) p-3 shadow-(--shadow-lg) duration-150 fade-in zoom-in-95", place.above ? "bottom-full mb-2" : "top-full mt-2", place.right ? "right-0" : "left-0")}>
        <li className="text-xs font-semibold text-(--text-muted)">What the score is made of</li>
        {match.reasons.map((reason) => (
          <li key={reason.label}>
            <p className="mb-1 flex justify-between text-[13px]"><span>{reason.label}</span><span className="font-semibold tabular-nums">{reason.value}</span></p>
            <span className="block h-1.5 overflow-hidden rounded-full bg-(--surface-2)"><span className="block h-full rounded-full bg-(--primary-solid)" style={{ width: `${reason.value}%` }} /></span>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** The next step with this person: request a swap, or where you already stand. */
function NextStep({ match, onRequest }: { match: SwapMatch; onRequest: () => void }) {
  if (match.pairStatus !== "none") return <Chip tone="success">{PAIR_LABELS[match.pairStatus]}</Chip>;
  return <Button onClick={onRequest} size="sm" type="button"><ArrowLeftRight size={14} /> Request swap</Button>;
}

/** The two sides of the swap in one short line each, for phones. */
function SidesLine({ match }: { match: SwapMatch }) {
  const first = match.person.name.split(" ")[0];
  return (
    <p className="grid min-w-0 gap-0.5 text-[13px] leading-snug">
      <span className="truncate"><span className="text-(--text-muted)">You teach </span><strong className="font-semibold">{names(match.youTeach)}</strong></span>
      <span className="truncate"><span className="text-(--text-muted)">{first} teaches </span><strong className="font-semibold text-(--primary-text)">{names(match.youLearn)}</strong></span>
    </p>
  );
}

/** Phones: one short card. The person and score on top, the swap and the button underneath. */
function CompactMatch({ match, onRequest, full }: { match: SwapMatch; onRequest: () => void; full?: boolean }) {
  return (
    <div className="grid gap-2.5 sm:hidden">
      <div className="flex items-center gap-2.5">
        <PersonAvatar person={match.person} size="sm" />
        <span className="grid min-w-0 flex-1">
          <Link className="truncate text-sm font-semibold" href={`/people/${match.person.username}`}>{match.person.name}</Link>
          <span className="text-xs text-(--text-muted)">{full ? "Full match · " : ""}Trust {Math.round(match.person.trust)}</span>
        </span>
        <Score match={match} size="sm" />
      </div>
      <div className="flex items-center gap-3">
        <span className="min-w-0 flex-1"><SidesLine match={match} /></span>
        {match.pairStatus !== "none" ? <Chip tone="success">{PAIR_LABELS[match.pairStatus]}</Chip> : <Button className="h-8 shrink-0 px-3 text-[13px]" onClick={onRequest} size="sm" type="button"><ArrowLeftRight size={13} /> Request</Button>}
      </div>
    </div>
  );
}

/** A full match: you each teach what the other wants. */
export function FullMatchCard({ match, onRequest }: { match: SwapMatch; onRequest: () => void }) {
  return (
    <article className="card-interactive rounded-xl border border-(--line) border-t-4 border-t-(--primary-solid) bg-(--surface) p-3.5 shadow-(--shadow-sm) sm:p-5">
      <CompactMatch full match={match} onRequest={onRequest} />
      <div className="flex items-center gap-3 max-sm:hidden">
        <PersonAvatar person={match.person} />
        <span className="grid min-w-0 flex-1">
          <Link className="truncate font-heading text-lg font-semibold hover:text-(--primary-text)" href={`/people/${match.person.username}`}>{match.person.name}</Link>
          <RatingText rating={match.person.rating} sessions={match.person.sessions} />
        </span>
        <Chip tone="success">Full match</Chip>
      </div>
      <div className="mt-4 grid grid-cols-2 divide-x divide-(--primary-soft-line) rounded-xl bg-(--primary-soft) p-3 max-sm:hidden">
        <p className="pr-3"><span className="block text-xs text-(--text-muted)">You teach</span><strong className="text-sm">{names(match.youTeach)}</strong></p>
        <p className="pl-3"><span className="block text-xs text-(--text-muted)">You learn</span><strong className="text-sm text-(--primary-text)">{names(match.youLearn)}</strong></p>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 max-sm:hidden">
        <Score match={match} size="lg" />
        <NextStep match={match} onRequest={onRequest} />
      </div>
    </article>
  );
}

/** A partial match, as a row: only one direction fits so far. */
export function PartialMatchRow({ match, onRequest }: { match: SwapMatch; onRequest: () => void }) {
  const first = match.person.name.split(" ")[0];
  return (
    <li className="transition-colors duration-300 hover:bg-(--surface-2) p-3.5 sm:grid sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-center sm:gap-4 sm:p-4">
      <CompactMatch match={match} onRequest={onRequest} />
      <span className="flex min-w-0 items-center gap-3 max-sm:hidden">
        <PersonAvatar person={match.person} size="sm" />
        <span className="grid min-w-0">
          <Link className="truncate font-semibold hover:text-(--primary-text)" href={`/people/${match.person.username}`}>{match.person.name}</Link>
          <span className="text-[13px] text-(--text-muted)">Trust {Math.round(match.person.trust)}</span>
        </span>
      </span>
      <p className="max-sm:hidden"><span className="block text-xs text-(--text-muted)">You teach {first}</span><strong className="text-sm">{names(match.youTeach)}</strong></p>
      <p className="max-sm:hidden"><span className="block text-xs text-(--text-muted)">{first} teaches you</span><strong className="text-sm">{names(match.youLearn)}</strong></p>
      <span className="flex items-center justify-between gap-3 max-sm:hidden sm:justify-end">
        <Score match={match} size="md" />
        <NextStep match={match} onRequest={onRequest} />
      </span>
    </li>
  );
}
