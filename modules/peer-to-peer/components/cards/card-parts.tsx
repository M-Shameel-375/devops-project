"use client";

import { ArrowLeftRight, GraduationCap, Sparkles, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import type { ComponentProps, ReactNode } from "react";

import { labelFor, SKILL_LEVELS, type SkillLevel, type SkillType } from "@/modules/peer-to-peer/lib/skills";
import { cn } from "@/lib/utils";

/**
 * Pieces shared by every skill-swap card (my skills, explore, matches, swap requests),
 * so they read the same way everywhere: who, what skill, what's exchanged, then the details.
 */

const LEVEL_ORDER: SkillLevel[] = ["beginner", "intermediate", "advanced", "expert"];

/** The card itself: a soft lift on hover, and a thin coloured edge for the post type. */
export function CardFrame({ accent, className, children, ...props }: { accent?: SkillType } & ComponentProps<"article">) {
  return (
    <article
      className={cn(
        "group/card relative flex h-full flex-col overflow-hidden rounded-xl border border-(--line) bg-(--surface) shadow-(--shadow-sm) transition duration-300 ease-smooth hover:-translate-y-0.5 hover:border-(--line-strong) hover:shadow-(--shadow-md)",
        className,
      )}
      {...props}
    >
      {accent && <span aria-hidden className={cn("absolute inset-x-0 top-0 h-0.5", accent === "teach" ? "bg-(--primary-solid)" : "bg-(--info)")} />}
      {children}
    </article>
  );
}

/** A list item that fades in, used by every card grid. */
export function CardItem({ children }: { children: ReactNode }) {
  return (
    <motion.li animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} initial={{ opacity: 0, y: 8 }} layout="position" transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.li>
  );
}

/** "Teaches" or "Wants to learn", with its own icon so it never depends on colour. */
export function TypeTag({ type, mine = false }: { type: SkillType; mine?: boolean }) {
  const teaching = type === "teach";
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold", teaching ? "bg-(--primary-soft) text-(--on-primary-soft)" : "bg-(--info-soft) text-(--info)")}>
      {teaching ? <Sparkles size={12} /> : <GraduationCap size={12} />}
      {teaching ? (mine ? "I can teach" : "Teaches") : mine ? "I want to learn" : "Wants to learn"}
    </span>
  );
}

/** Four small bars filled up to the level, with the level written beside them. */
export function LevelMeter({ level }: { level: SkillLevel }) {
  const rank = LEVEL_ORDER.indexOf(level) + 1;
  return (
    <span className="inline-flex items-center gap-1.5" title={`Level: ${labelFor(SKILL_LEVELS, level)}`}>
      <span aria-hidden className="flex items-end gap-0.5">
        {LEVEL_ORDER.map((item, index) => (
          <span className={cn("w-1 rounded-full", index < rank ? "bg-(--primary-solid)" : "bg-(--surface-3)")} key={item} style={{ height: 6 + index * 2 }} />
        ))}
      </span>
      <span className="font-semibold text-(--text)">{labelFor(SKILL_LEVELS, level)}</span>
    </span>
  );
}

/** A row of small facts, each with an icon. */
export function Facts({ items }: { items: { icon: LucideIcon; label: ReactNode; title?: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-[13px] text-(--text-muted)">
      {items.map(({ icon: Icon, label, title }, index) => (
        <li className="inline-flex items-center gap-1.5" key={index} title={title}>
          <Icon className="shrink-0 text-(--text-subtle)" size={13} />
          {label}
        </li>
      ))}
    </ul>
  );
}

/** What's offered back in a swap, as chips. */
export function ExchangeBox({ label, skills, openToAny, empty = "Not set yet" }: { label: string; skills: string[]; openToAny?: boolean; empty?: string }) {
  return (
    <div className="rounded-xl border border-(--line) bg-(--surface-2) p-2.5">
      <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-(--text-subtle)">
        <ArrowLeftRight className="text-(--primary-text)" size={12} /> {label}
      </p>
      {skills.length || openToAny ? (
        <ul className="flex flex-wrap gap-1">
          {skills.slice(0, 5).map((skill) => (
            <li className="rounded-md border border-(--line) bg-(--surface) px-2 py-0.5 text-[13px] font-semibold" key={skill}>{skill}</li>
          ))}
          {skills.length > 5 && <li className="px-1 py-0.5 text-[13px] text-(--text-muted)">+{skills.length - 5} more</li>}
          {openToAny && <li className="rounded-md border border-dashed border-(--line-strong) px-2 py-0.5 text-[13px] font-semibold text-(--text-muted)">{skills.length ? "or anything" : "Open to anything"}</li>}
        </ul>
      ) : (
        <p className="text-[13px] text-(--text-muted)">{empty}</p>
      )}
    </div>
  );
}

/** Small labelled numbers along the bottom of a card. */
export function MiniStats({ items }: { items: { label: string; value: number | string }[] }) {
  return (
    <dl className="grid grid-flow-col divide-x divide-(--line) rounded-xl border border-(--line)">
      {items.map((item) => (
        <div className="grid justify-items-center px-2 py-1.5" key={item.label}>
          <dt className="order-2 text-[11px] text-(--text-subtle)">{item.label}</dt>
          <dd className="font-heading text-base font-semibold tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A small ring for a 0 to 100 score. */
export function ScoreRing({ value, size = 44 }: { value: number; size?: number }) {
  const stroke = 4;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg aria-hidden className="-rotate-90" height={size} viewBox={`0 0 ${size} ${size}`} width={size}>
        <circle cx={size / 2} cy={size / 2} fill="none" r={radius} stroke="var(--surface-3)" strokeWidth={stroke} />
        <circle className="transition-[stroke-dashoffset] duration-700 ease-smooth" cx={size / 2} cy={size / 2} fill="none" r={radius} stroke="var(--primary-solid)" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - Math.min(value, 100) / 100)} strokeLinecap="round" strokeWidth={stroke} />
      </svg>
      <span className="absolute font-heading text-[13px] font-semibold tabular-nums">{value}</span>
    </span>
  );
}
