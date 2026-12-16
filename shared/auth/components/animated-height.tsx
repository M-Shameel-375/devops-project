"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

export const AUTH_SWITCH_TRANSITION = { duration: 0.45, ease: [0.45, 0, 0.15, 1] } as const;

/**
 * Grows and shrinks smoothly with its content, so a taller form moves the page
 * gradually. The small padding keeps focus rings from being clipped.
 */
export function AnimatedHeight({ children }: { children: ReactNode }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;

    const observer = new ResizeObserver(() => setHeight(content.offsetHeight));
    observer.observe(content);

    return () => observer.disconnect();
  }, []);

  return (
    <motion.div
      animate={{ height }}
      className="-mx-1.5 overflow-hidden"
      initial={false}
      transition={reduceMotion ? { duration: 0 } : AUTH_SWITCH_TRANSITION}
    >
      <div className="p-1.5" ref={contentRef}>
        {children}
      </div>
    </motion.div>
  );
}
