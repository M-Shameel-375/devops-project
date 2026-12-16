"use client";

import { useCallback, useEffect, useId, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";

import { isFresh, loadData, readData, subscribe, writeData } from "./data-store";

type Updater<T> = T | null | ((current: T | null) => T | null);

const reloaders = new Set<() => Promise<void>>();

/** Reloads the data of everything on screen. */
export async function refreshData() {
  await Promise.all([...reloaders].map((reload) => reload()));
}

export const errorMessage = (error: unknown, fallback = "That didn't work. Please try again.") =>
  error instanceof Error && error.message ? error.message : fallback;

export interface MutateOptions {
  /** Shown when the server confirms the change. */
  success?: string;
  /** Reload the data from the server after it succeeds, for values only the server knows. */
  reloadAfter?: boolean;
}

/**
 * Loads data for a page and keeps it on screen while it refreshes.
 *
 * With a key (usually the API url), a page you've seen before appears at once and
 * refreshes quietly in the background. `mutate` changes the screen straight away,
 * then saves; if saving fails, the change is undone and the error is shown.
 */
export function useApiData<T>(load: () => Promise<T>, key?: string) {
  const localId = useId();
  const storeKey = key ?? `local:${localId}`;

  const data = useSyncExternalStore(
    useCallback((listener) => subscribe(storeKey, listener), [storeKey]),
    () => readData<T>(storeKey) ?? null,
    () => null,
  );
  const [error, setError] = useState<{ key: string; message: string } | null>(null);
  const [settledKey, setSettledKey] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      await loadData(storeKey, load);
      setError(null);
    } catch (loadError) {
      setError({ key: storeKey, message: errorMessage(loadError, "Something went wrong. Please try again.") });
    } finally {
      setSettledKey(storeKey);
    }
  }, [load, storeKey]);

  useEffect(() => {
    // Data loaded a moment ago (for example on hover) doesn't need loading again.
    const timer = window.setTimeout(() => (isFresh(storeKey) ? setSettledKey(storeKey) : void reload()), 0);
    reloaders.add(reload);
    return () => {
      window.clearTimeout(timer);
      reloaders.delete(reload);
    };
  }, [reload, storeKey]);

  const setData = useCallback(
    (next: Updater<T>) => {
      const current = readData<T>(storeKey) ?? null;
      const value = typeof next === "function" ? (next as (current: T | null) => T | null)(current) : next;
      if (value !== null) writeData(storeKey, value);
    },
    [storeKey],
  );

  /** Shows a change at once, then saves it. Returns the server's reply, or undefined if it failed. */
  const mutate = useCallback(
    async <R>(change: (current: T) => T, request: () => Promise<R>, options: MutateOptions = {}): Promise<R | undefined> => {
      const before = readData<T>(storeKey);
      if (before !== undefined && before !== null) writeData(storeKey, change(before));
      try {
        const result = await request();
        if (options.success) toast.success(options.success);
        if (options.reloadAfter) void reload();
        return result;
      } catch (mutateError) {
        if (before !== undefined) writeData(storeKey, before);
        toast.error(errorMessage(mutateError));
        void reload();
        return undefined;
      }
    },
    [reload, storeKey],
  );

  const shownError = error?.key === storeKey ? error.message : "";
  const loading = data === null && !shownError && settledKey !== storeKey;

  return { data, setData, mutate, error: shownError, loading, reload };
}
