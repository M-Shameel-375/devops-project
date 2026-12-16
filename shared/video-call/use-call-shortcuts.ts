"use client";

import { useEffect, useRef } from "react";

import type { CallPanel } from "./call-room-controls";
import type { JitsiCall } from "./use-jitsi";

interface ShortcutActions {
  call: JitsiCall;
  toggleFullscreen: () => void;
  openPanel: (panel: CallPanel) => void;
  toggleBoard: () => void;
  showShortcuts: () => void;
  closeAll: () => void;
}

/**
 * Keyboard shortcuts in a call (listed in SHORTCUTS), except while typing.
 * Keys pressed inside the video frame stay with Jitsi.
 */
export function useCallShortcuts(actions: ShortcutActions) {
  // The latest actions, so the listener is added once and never goes stale.
  const latest = useRef(actions);
  useEffect(() => {
    latest.current = actions;
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("input, textarea, select, [contenteditable]") || event.ctrlKey || event.metaKey || event.altKey) return;
      const { call, toggleFullscreen, openPanel, toggleBoard, showShortcuts, closeAll } = latest.current;
      const keys: Record<string, () => void> = {
        m: call.toggleAudio,
        v: call.toggleVideo,
        s: call.toggleShare,
        h: call.toggleHand,
        t: call.toggleTileView,
        w: toggleBoard,
        f: toggleFullscreen,
        c: () => openPanel("chat"),
        a: () => openPanel("agenda"),
        n: () => openPanel("notes"),
        p: () => openPanel("people"),
      };
      const run = event.key === "?" ? showShortcuts : event.key === "Escape" ? closeAll : keys[event.key.toLowerCase()];
      if (!run) return;
      run();
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
