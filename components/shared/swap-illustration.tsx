"use client";

import { BadgeCheck, Star } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

import { HandNote, Tape } from "@/components/shared/scribble";
import { cn } from "@/lib/utils";

/** A profile card pinned to the page with tape, slightly crooked like a real one. */
export function PinnedCard({ initials, name, teaches, wants, rating, rotate, className }: { initials: string; name: string; teaches: string; wants: string; rating: string; rotate: number; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      style={{ rotate }}
      transition={{ type: "spring", stiffness: 260, damping: 18 }}
      whileHover={reduced ? undefined : { rotate: 0, y: -4, scale: 1.02 }}
    >
      <div className="relative w-60 rounded-[14px] border border-(--line) bg-(--surface) p-4 shadow-[0_1px_0_var(--line),0_18px_40px_-18px_rgb(0_0_0/0.25)] sm:w-64">
        <Tape className="-top-2.5 left-1/2 -translate-x-1/2" />
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full bg-(--primary-soft) font-heading text-sm font-bold text-(--on-primary-soft)">{initials}</span>
          <span className="grid">
            <strong className="flex items-center gap-1 font-heading text-[15px] font-bold">{name} <BadgeCheck className="text-(--primary-text)" size={14} /></strong>
            <small className="flex items-center gap-1 text-xs text-(--text-muted)"><Star className="fill-current text-(--warning)" size={11} /> {rating}</small>
          </span>
        </div>
        <dl className="mt-3 grid gap-1.5 text-[13px]">
          <div className="flex justify-between gap-2"><dt className="text-(--text-subtle)">Teaches</dt><dd className="font-semibold">{teaches}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-(--text-subtle)">Wants</dt><dd className="font-semibold">{wants}</dd></div>
        </dl>
      </div>
    </motion.div>
  );
}


/** Two people whose skills mirror each other: the whole idea of a swap, in one picture. Example data. */
export function SwapIllustration({ className }: { className?: string }) {
  return (
    <div aria-label="Example: a two-way match between two members" className={cn("relative mx-auto h-[22rem] w-full max-w-md", className)} role="img">
      <PinnedCard className="absolute top-2 left-0" initials="AK" name="Ayesha" rating="4.9 · 12 swaps" rotate={-4} teaches="React" wants="Python" />
      <PinnedCard className="absolute right-0 bottom-2" initials="HR" name="Hamza" rating="4.8 · 9 swaps" rotate={3} teaches="Python" wants="React" />
      <HandNote arrow="down-right" className="absolute top-[45%] left-[8%] -rotate-3">a two-way match</HandNote>
    </div>
  );
}
