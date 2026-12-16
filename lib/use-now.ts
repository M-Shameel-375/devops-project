"use client";

import { useEffect, useState } from "react";

/** The current time, refreshed on an interval, so time-based labels stay right without impure renders. */
export function useNow(everyMs = 60_000) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(timer);
  }, [everyMs]);

  return now;
}
