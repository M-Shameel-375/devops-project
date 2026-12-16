"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Small hand-drawn touches. Use one or two per page at most: they're meant to feel like
 * a person marked up the page, not to decorate everything.
 */

/** A wobbly underline that draws itself under a word. */
export function ScribbleUnderline({ children, className, delay = 0.4, play = true }: { children: ReactNode; className?: string; delay?: number; play?: boolean }) {
  const reduced = useReducedMotion();
  return (
    <span className={cn("relative inline-block whitespace-nowrap", className)}>
      {children}
      <svg aria-hidden className="pointer-events-none absolute -bottom-[0.18em] left-[-2%] h-[0.32em] w-[104%] overflow-visible text-(--primary-solid)" preserveAspectRatio="none" viewBox="0 0 200 16">
        <motion.path
          animate={{ pathLength: play || reduced ? 1 : 0 }}
          d="M3 11.5c22-5.6 46-7.4 71-6.9 24 .4 45 3.4 68 3.8 19 .3 37-1.6 55-4.7"
          fill="none"
          initial={{ pathLength: reduced ? 1 : 0 }}
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="5"
          transition={{ duration: 0.9, delay, ease: [0.65, 0, 0.35, 1] }}
        />
      </svg>
    </span>
  );
}

/** A marker swipe behind a word, slightly uneven like a real highlighter. */
export function MarkerHighlight({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("relative inline-block", className)}>
      <span aria-hidden className="absolute inset-x-[-0.12em] top-[0.32em] bottom-[0.02em] -z-10 -rotate-1 rounded-[0.35em_0.5em_0.4em_0.6em] bg-(--highlight)" />
      {children}
    </span>
  );
}

/** A handwritten note with a curved arrow pointing at something. */
export function HandNote({ children, className, arrow = "down-right" }: { children: ReactNode; className?: string; arrow?: "down-right" | "down-left" | "left" }) {
  const paths = {
    "down-right": "M6 6c14 2 26 10 30 24",
    "down-left": "M36 6C22 8 10 16 6 30",
    left: "M40 14C28 6 16 8 6 16",
  } as const;
  const heads = {
    "down-right": "M29 26l7 5 1-9",
    "down-left": "M2 22l4 9 7-5",
    left: "M12 10l-6 6 8 3",
  } as const;
  return (
    <span className={cn("inline-flex items-start gap-1 font-hand text-[1.35rem] leading-none text-(--text-muted)", className)}>
      {children}
      <svg aria-hidden className="mt-2 size-10 shrink-0 text-(--text-subtle)" fill="none" viewBox="0 0 44 36">
        <path d={paths[arrow]} stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
        <path d={heads[arrow]} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      </svg>
    </span>
  );
}

/** A strip of tape, for cards pinned to the page. */
export function Tape({ className }: { className?: string }) {
  return <span aria-hidden className={cn("absolute h-5 w-16 rotate-[-4deg] bg-(--highlight)/70 shadow-(--shadow-sm) [clip-path:polygon(3%_0,97%_6%,100%_100%,0_92%)]", className)} />;
}
