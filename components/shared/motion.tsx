"use client";

import { flushSync } from "react-dom";

/** Crossfades a whole-page colour change where the browser supports it. */
export function withViewTransition(update: () => void) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduced || !document.startViewTransition) {
    update();
    return;
  }

  document.startViewTransition(() => flushSync(update));
}
