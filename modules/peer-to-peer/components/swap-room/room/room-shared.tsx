"use client";

import { ChevronDown, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Goals and Sessions belong to one swap; Media and Saved to the whole chat. Reviews open from the chat menu. */
export const PANEL_TABS = ["Goals", "Sessions", "Media", "Saved"] as const;

export type PanelTab = (typeof PANEL_TABS)[number];

export interface RoomInfo {
  conversationId: string;
  partnerName: string;
  youTeach: string | null;
  youLearn: string | null;
  open: boolean;
  /** The chosen swap is paused: goals still work, new sessions wait. */
  paused?: boolean;
}

export const first = (name: string) => name.split(" ")[0];

export function ProgressRing({ percent, size = 36, label }: { percent: number; size?: number; label?: string }) {
  const stroke = size > 50 ? 5 : 3;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <span className="relative grid shrink-0 place-items-center" style={{ height: size, width: size }}>
      <svg aria-hidden="true" className="size-full -rotate-90" viewBox={`0 0 ${size} ${size}`}>
        <circle className="stroke-(--surface-3)" cx={size / 2} cy={size / 2} fill="none" r={radius} strokeWidth={stroke} />
        <circle className="stroke-(--primary-solid) transition-[stroke-dashoffset] duration-500 ease-smooth" cx={size / 2} cy={size / 2} fill="none" r={radius} strokeDasharray={circumference} strokeDashoffset={circumference * (1 - percent / 100)} strokeLinecap="round" strokeWidth={stroke} />
      </svg>
      {/* The text shrinks to fit inside the ring, so "100%" never spills over the edge. */}
      <span className={cn("absolute leading-none font-semibold tracking-tight whitespace-nowrap tabular-nums", size > 50 && "font-heading")} style={{ fontSize: Math.round((size - stroke * 2) * ((label ?? `${percent}%`).length >= 4 ? 0.26 : 0.32)) }}>{label ?? `${percent}%`}</span>
    </span>
  );
}

/** One clearly separated block of the panel, which can be folded away. */
export function Section({ icon: Icon, title, subtitle, meta, defaultOpen = true, children }: { icon: LucideIcon; title: string; subtitle?: string | null; meta?: string; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="overflow-hidden rounded-xl border border-(--line) bg-(--surface) shadow-(--shadow-sm)">
      <button aria-expanded={open} className="flex w-full items-center gap-2.5 p-3 text-left transition-colors duration-150 hover:bg-(--surface-2) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--primary-solid)" onClick={() => setOpen((value) => !value)} type="button">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)"><Icon size={15} /></span>
        <span className="grid min-w-0 flex-1">
          <strong className="truncate text-sm font-semibold">{title}</strong>
          {subtitle && <small className="truncate text-xs text-(--text-muted)">{subtitle}</small>}
        </span>
        {meta && <span className="shrink-0 rounded-md bg-(--surface-3) px-1.5 py-0.5 text-xs font-semibold text-(--text-muted) tabular-nums">{meta}</span>}
        <ChevronDown className={cn("shrink-0 text-(--text-subtle) transition-transform duration-200", open && "rotate-180")} size={15} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}>
            <div className="border-t border-(--line) p-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
