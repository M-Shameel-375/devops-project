"use client";

import { useSyncExternalStore } from "react";

/** "Reduce motion" for this device. A class on <html> (set before the page paints) calms CSS; MotionConfig calms the rest. */
export const REDUCE_MOTION_KEY = "sv-reduce-motion";
const CHANGED = "sv-display-prefs";

function read() {
  try {
    return window.localStorage.getItem(REDUCE_MOTION_KEY) === "1";
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(CHANGED, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGED, listener);
    window.removeEventListener("storage", listener);
  };
}

export function useReduceMotion() {
  return useSyncExternalStore(subscribe, read, () => false);
}

export function setReduceMotion(on: boolean) {
  try {
    if (on) window.localStorage.setItem(REDUCE_MOTION_KEY, "1");
    else window.localStorage.removeItem(REDUCE_MOTION_KEY);
  } catch {
    // Blocked storage: it lasts until the page reloads.
  }
  document.documentElement.classList.toggle("reduce-motion", on);
  window.dispatchEvent(new Event(CHANGED));
}
