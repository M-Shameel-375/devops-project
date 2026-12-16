"use client";

/**
 * The call you're in, remembered in this browser tab. If you leave the call screen without
 * hanging up (a back gesture, a link), the app shows a "Return to call" bar to get back.
 */

const KEY = "sv-active-call";
/** A remembered call is dropped after this long, since the call has surely ended. */
const MAX_AGE_MS = 3 * 60 * 60 * 1000;

export interface ActiveCall {
  callId: string;
  partner: string;
  topic: string;
  since: number;
  audioMuted: boolean;
  videoMuted: boolean;
}

export function readActiveCall(): ActiveCall | null {
  try {
    const value = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null") as ActiveCall | null;
    return value && Date.now() - value.since < MAX_AGE_MS ? value : null;
  } catch {
    return null;
  }
}

export function saveActiveCall(call: ActiveCall) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(call));
  } catch {
    // Without storage there's simply no return bar.
  }
}

export function clearActiveCall() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
