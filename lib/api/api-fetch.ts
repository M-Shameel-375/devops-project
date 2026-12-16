"use client";

import { hardNavigate } from "@/lib/hard-navigate";

/** Makes a JSON API caller. A lost session goes back to the given sign-in page. */
export function createApiFetch(signInPath: string) {
  return async function apiFetch<T>(url: string, init?: { method?: string; body?: unknown }): Promise<T> {
    const response = await fetch(url, {
      method: init?.method ?? "GET",
      cache: "no-store",
      headers: init?.body ? { "Content-Type": "application/json" } : undefined,
      body: init?.body ? JSON.stringify(init.body) : undefined,
    });
    const result = await response.json().catch(() => null);

    if (response.status === 401) {
      hardNavigate(signInPath);
      throw new Error("Your session has ended.");
    }

    if (!response.ok) throw new Error(result?.error ?? "Something went wrong. Please try again.");

    return result as T;
  };
}
