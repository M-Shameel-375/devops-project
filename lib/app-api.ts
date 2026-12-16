"use client";

import { createApiFetch, prefetchData } from "@/lib/api-client";

export const appFetch = createApiFetch("/login");

/** Loads an API url in the background, so its page opens with data already there. */
export function prefetchApi(url: string) {
  prefetchData(url, () => appFetch(url));
}
