"use client";

import { motion, type HTMLMotionProps } from "motion/react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Rises gently into place the first time it scrolls into view. */
export function Reveal({
  delay = 0,
  ...props
}: HTMLMotionProps<"div"> & { delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      transition={{ duration: 0.85, delay, ease: [0.22, 1, 0.36, 1] }}
      viewport={{ once: true, amount: 0.2 }}
      whileInView={{ opacity: 1, y: 0 }}
      {...props}
    />
  );
}

interface SectionHeadingProps {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  id: string;
  align?: "center" | "left";
  className?: string;
}

export function SectionHeading({ eyebrow, title, description, id, align = "center", className }: SectionHeadingProps) {
  return (
    <Reveal className={cn(align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-xl", className)}>
      <p className="text-sm font-extrabold tracking-wide text-(--primary-text)">{eyebrow}</p>
      <h2
        className="mt-3 font-heading text-[clamp(2rem,4.4vw,3.4rem)] leading-[1.08] font-extrabold tracking-[-0.03em] text-balance"
        id={id}
      >
        {title}
      </h2>
      {description && <p className="mt-4 text-lg leading-relaxed text-(--text-muted)">{description}</p>}
    </Reveal>
  );
}
