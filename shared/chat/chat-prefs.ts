"use client";

import { useSyncExternalStore } from "react";

import type { AiVisibilityPref } from "@/shared/ai/ai";

/**
 * Small per-device chat settings: unsent drafts, pinned and muted chats, wallpaper and @ai visibility.
 * They live in this browser only, like most chat apps keep drafts.
 * Storage can be blocked, so every read and write is allowed to fail quietly.
 */

const DRAFTS_KEY = "sv-chat-drafts";
const PINNED_KEY = "sv-chat-pinned";
const MUTED_KEY = "sv-chat-muted";
const WALLPAPER_KEY = "sv-chat-wallpaper";
const AI_VISIBILITY_KEY = "sv-chat-ai-visibility";
const CHANGED = "sv-chat-prefs";
const MAX_PINNED_CHATS = 5;

type Drafts = Record<string, string>;

/** Chat backgrounds. Each one is drawn from the theme colours, so it suits light and dark mode. */
export const CHAT_WALLPAPERS = [
  { id: "clear", label: "Clear", className: "bg-(--page-cool)" },
  { id: "soft", label: "Soft", className: "bg-(--surface-2)" },
  { id: "dots", label: "Dots", className: "bg-(--surface-2) bg-[radial-gradient(var(--line-strong)_0.8px,transparent_0.8px)] bg-size-[16px_16px]" },
  { id: "grid", label: "Grid", className: "bg-(--bg) bg-[linear-gradient(var(--line)_1px,transparent_1px),linear-gradient(90deg,var(--line)_1px,transparent_1px)] bg-size-[22px_22px]" },
  { id: "tint", label: "Tint", className: "bg-(--primary-soft)/45" },
] as const;
export type ChatWallpaper = (typeof CHAT_WALLPAPERS)[number]["id"];

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Blocked storage: the setting lasts until the page reloads.
  }
  snapshot = null;
  window.dispatchEvent(new Event(CHANGED));
}

interface ChatPrefs {
  drafts: Drafts;
  pinned: string[];
  muted: string[];
  wallpaper: ChatWallpaper;
  /** Who sees @ai answers: ask each time (the first time too), only me, or both people. */
  aiVisibility: AiVisibilityPref;
}

const EMPTY: ChatPrefs = { drafts: {}, pinned: [], muted: [], wallpaper: "clear", aiVisibility: "ask" };
let snapshot: ChatPrefs | null = null;

function getSnapshot(): ChatPrefs {
  snapshot ??= { drafts: read<Drafts>(DRAFTS_KEY, {}), pinned: read<string[]>(PINNED_KEY, []), muted: read<string[]>(MUTED_KEY, []), wallpaper: read<ChatWallpaper>(WALLPAPER_KEY, "clear"), aiVisibility: read<AiVisibilityPref>(AI_VISIBILITY_KEY, "ask") };
  return snapshot;
}

function subscribe(onChange: () => void) {
  const handle = () => {
    snapshot = null;
    onChange();
  };
  window.addEventListener(CHANGED, handle);
  window.addEventListener("storage", handle);
  return () => {
    window.removeEventListener(CHANGED, handle);
    window.removeEventListener("storage", handle);
  };
}

export function useChatPrefs() {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

export function readDraft(conversationId: string) {
  return getSnapshot().drafts[conversationId] ?? "";
}

export function saveDraft(conversationId: string, text: string) {
  const drafts = { ...getSnapshot().drafts };
  if (text.trim()) drafts[conversationId] = text.slice(0, 2000);
  else delete drafts[conversationId];
  write(DRAFTS_KEY, drafts);
}

export function togglePinnedChat(conversationId: string) {
  const pinned = getSnapshot().pinned;
  const next = pinned.includes(conversationId) ? pinned.filter((id) => id !== conversationId) : [conversationId, ...pinned].slice(0, MAX_PINNED_CHATS);
  write(PINNED_KEY, next);
  return next.includes(conversationId);
}

export function toggleMutedChat(conversationId: string) {
  const muted = getSnapshot().muted;
  const next = muted.includes(conversationId) ? muted.filter((id) => id !== conversationId) : [...muted, conversationId];
  write(MUTED_KEY, next);
  return next.includes(conversationId);
}

export function setChatWallpaper(wallpaper: ChatWallpaper) {
  write(WALLPAPER_KEY, wallpaper);
}

export function setAiVisibility(value: AiVisibilityPref) {
  write(AI_VISIBILITY_KEY, value);
}

export function isMutedChat(conversationId: string) {
  return getSnapshot().muted.includes(conversationId);
}

export { MAX_PINNED_CHATS };
