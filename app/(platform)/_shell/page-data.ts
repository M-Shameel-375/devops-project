"use client";

import { prefetchApi } from "@/lib/app-api";

/**
 * The data each page loads first. Loading it early (on hover, or when the app is idle)
 * means the page opens with its data already there, instead of a skeleton.
 * Keep these urls the same as the keys the pages use with useApiData, and only list
 * urls whose page keeps the API reply exactly as it comes (appFetch(url) with no changes).
 */
const PAGE_DATA: Record<string, string[]> = {
  "/dashboard": ["/api/me/overview"],
  "/skills": ["/api/me/skills"],
  "/matches": ["/api/matches", "/api/me/skills"],
  // Explore keeps only part of its reply (the list, plus a cursor for more), so only its catalog is preloaded.
  "/explore": ["/api/me/skills/catalog"],
  "/swaps": ["/api/swaps"],
  "/sessions": ["/api/sessions"],
  "/account/preferences": ["/api/me/preferences"],
  "/account/security": ["/api/me/sessions"],
  "/account/profile": ["/api/me/portfolio"],
  "/account/support": ["/api/me/support"],
};

/** Pages most people open in a visit, loaded quietly once the app is idle. */
const WARM_UP = ["/dashboard", "/swaps", "/skills", "/sessions", "/matches"];

export function prefetchPage(href: string) {
  PAGE_DATA[href]?.forEach(prefetchApi);
}

/** Loads the common pages' data in the background, one after another, when the browser is idle. */
export function warmUpPages(current: string) {
  const pages = WARM_UP.filter((href) => href !== current);
  const idle = (run: () => void) => (typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(run, { timeout: 4000 }) : setTimeout(run, 1500));
  let index = 0;
  const next = () => {
    const href = pages[index++];
    if (!href) return;
    prefetchPage(href);
    idle(next);
  };
  idle(next);
}

/** Props for a nav link that loads its page's data as soon as the pointer or focus arrives. */
export const prefetchProps = (href: string) => ({
  onFocus: () => prefetchPage(href),
  onPointerEnter: () => prefetchPage(href),
  onTouchStart: () => prefetchPage(href),
});
