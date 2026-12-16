"use client";

import { useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent, type RefObject } from "react";

import type { PanelTab } from "../room-panel";

// From this width the panel opens beside the chat. Below it, the panel slides over the chat.
const WIDE_QUERY = "(min-width: 1200px)";
export const PANEL_DEFAULT_WIDTH = 360;
export const PANEL_MIN_WIDTH = 300;
export const PANEL_MAX_WIDTH = 640;
export const CHAT_MIN_WIDTH = 420;
const RESIZE_KEY_STEP = 24;
const WIDTH_KEY = "sv-swap-panel-width";
const OPEN_KEY = "sv-swap-panel-open";

function readStored(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function store(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked. The choice still applies until the page reloads.
  }
}

function subscribeToWidth(onChange: () => void) {
  const query = window.matchMedia(WIDE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * The chat's side panel: the swap plan or the AI. Wide screens show it beside the chat,
 * remember whether it was open, and let you resize it. Smaller screens show it as a
 * drawer that only opens when asked, so a chat always opens on the messages.
 */
export function useSidePanel(rootRef: RefObject<HTMLDivElement | null>) {
  const isWide = useSyncExternalStore(subscribeToWidth, () => window.matchMedia(WIDE_QUERY).matches, () => true);
  const [panelOpen, setPanelOpen] = useState(() => (typeof window === "undefined" ? true : readStored(OPEN_KEY) !== "0"));
  const [sheetOpen, setSheetOpen] = useState(false);
  const [view, setView] = useState<"room" | "ai">("room");
  const [tab, setTab] = useState<PanelTab>("Goals");
  const [width, setWidth] = useState(() => {
    const saved = Number(typeof window === "undefined" ? 0 : readStored(WIDTH_KEY));
    return saved >= PANEL_MIN_WIDTH && saved <= PANEL_MAX_WIDTH ? saved : PANEL_DEFAULT_WIDTH;
  });
  const [resizing, setResizing] = useState(false);
  const dragStart = useRef<{ x: number; width: number } | null>(null);

  const isOpen = isWide ? panelOpen : sheetOpen;

  function toggle(next = !isOpen) {
    if (!isWide) return setSheetOpen(next);
    setPanelOpen(next);
    store(OPEN_KEY, next ? "1" : "0");
  }

  /** Opens the panel on a view, or closes it if that view is already showing. */
  function toggleView(next: "room" | "ai") {
    if (isOpen && view === next) return toggle(false);
    setView(next);
    toggle(true);
  }

  function openTab(next: PanelTab) {
    setView("room");
    setTab(next);
    toggle(true);
  }

  const clamp = (value: number) => Math.round(Math.max(PANEL_MIN_WIDTH, Math.min(value, PANEL_MAX_WIDTH, (rootRef.current?.clientWidth ?? Infinity) - CHAT_MIN_WIDTH)));

  function saveWidth(value: number) {
    setWidth(value);
    store(WIDTH_KEY, String(value));
  }

  /** Props for the drag handle between the chat and the panel (pointer and keyboard). */
  const handleProps = {
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      dragStart.current = { x: event.clientX, width };
      setResizing(true);
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      if (dragStart.current) setWidth(clamp(dragStart.current.width + dragStart.current.x - event.clientX));
    },
    onPointerUp: () => {
      if (!dragStart.current) return;
      dragStart.current = null;
      setResizing(false);
      store(WIDTH_KEY, String(width));
    },
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      saveWidth(clamp(width + (event.key === "ArrowLeft" ? RESIZE_KEY_STEP : -RESIZE_KEY_STEP)));
    },
    onDoubleClick: () => saveWidth(clamp(PANEL_DEFAULT_WIDTH)),
  };

  return { isWide, isOpen, view, tab, setTab, width, resizing, toggle, toggleView, openTab, handleProps };
}

export type SidePanel = ReturnType<typeof useSidePanel>;
