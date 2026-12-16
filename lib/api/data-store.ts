"use client";

/**
 * One shared place for data loaded from the API, by key (usually the API url).
 *
 * - Every screen that uses the same key sees the same data, and updates together.
 * - Member data is also kept in sessionStorage, so reloading the tab shows the last
 *   data at once while fresh data loads. It belongs to one account and one tab only.
 * - Loads for the same key share one request.
 */

const STORAGE_KEY = "sv-data";
const MAX_ENTRIES = 80;
/** Data younger than this is fresh enough that a page doesn't load it again on open. */
export const FRESH_MS = 15_000;

interface StoredData {
  owner: string;
  entries: [string, { value: unknown; at: number }][];
}

const entries = new Map<string, { value: unknown; at: number }>();
const listeners = new Map<string, Set<() => void>>();
const inflight = new Map<string, Promise<unknown>>();
let owner = "";
let saveTimer: number | undefined;

/** Admin data and one-off local keys stay in memory only. */
const persists = (key: string) => key.startsWith("/api/") && !key.startsWith("/api/admin");

function save() {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    if (!owner) return;
    const kept = [...entries].filter(([key]) => persists(key));
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ owner, entries: kept } satisfies StoredData));
    } catch {
      // Storage full or blocked: memory still works.
    }
  }, 400);
}

/**
 * Called once the signed-in account is known. Saved data from another account is
 * thrown away; saved data from this account is shown straight away.
 */
export function setDataOwner(userId: string) {
  if (owner === userId) return;
  owner = userId;
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null") as StoredData | null;
    if (saved?.owner !== userId) {
      sessionStorage.removeItem(STORAGE_KEY);
      return;
    }
    for (const [key, entry] of saved.entries) if (!entries.has(key)) entries.set(key, entry);
    for (const key of entries.keys()) notify(key);
  } catch {
    // Nothing saved, or storage is blocked.
  }
}

/** Forgets everything, for example when signing out. */
export function clearData() {
  entries.clear();
  owner = "";
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked.
  }
}

function notify(key: string) {
  listeners.get(key)?.forEach((listener) => listener());
}

export function readData<T>(key: string): T | undefined {
  return entries.get(key)?.value as T | undefined;
}

/** True when the data was loaded in the last few seconds. */
export function isFresh(key: string) {
  const entry = entries.get(key);
  return Boolean(entry && Date.now() - entry.at < FRESH_MS);
}

export function writeData(key: string, value: unknown) {
  entries.delete(key);
  entries.set(key, { value, at: Date.now() });
  if (entries.size > MAX_ENTRIES) entries.delete(entries.keys().next().value!);
  notify(key);
  if (persists(key)) save();
}

export function subscribe(key: string, listener: () => void) {
  let set = listeners.get(key);
  if (!set) listeners.set(key, (set = new Set()));
  set.add(listener);
  return () => {
    set.delete(listener);
    if (set.size === 0) listeners.delete(key);
  };
}

/** Forgets cached data whose key starts with the prefix, so the next visit loads it fresh. */
export function forgetCached(prefix: string) {
  for (const key of [...entries.keys()]) if (key.startsWith(prefix)) entries.delete(key);
  save();
}

/** Loads data for a key, sharing the request if one is already on its way. */
export function loadData<T>(key: string, load: () => Promise<T>): Promise<T> {
  const running = inflight.get(key);
  if (running) return running as Promise<T>;

  const request = load()
    .then((value) => {
      writeData(key, value);
      return value;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, request);
  return request;
}

/** Loads data in the background before it's needed, unless it's already fresh. */
export function prefetchData<T>(key: string, load: () => Promise<T>) {
  if (isFresh(key) || inflight.has(key)) return;
  loadData(key, load).catch(() => {
    // The page will try again, and show the error, when it opens.
  });
}
