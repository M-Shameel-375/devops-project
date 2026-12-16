import type { ExploreItem } from "@/modules/peer-to-peer/lib/swaps";
import type { ExploreFilterValues } from "./explore-filters";

export const EXPLORE_TABS = ["All", "Offers", "Requests"] as const;
export type ExploreTab = (typeof EXPLORE_TABS)[number];

/** Pages loaded with "Show more", for one set of filters. */
export interface MorePages {
  params: string;
  items: ExploreItem[];
  cursor: string | null;
}

/**
 * What Explore looked like when you left it: filters, extra pages and the post you opened.
 * It lives in memory, so going back to Explore puts you where you were. A reload starts fresh.
 */
const memory: {
  tab: ExploreTab;
  filters: ExploreFilterValues;
  more: MorePages | null;
  /** The post opened last, to scroll back to. */
  focusId: string | null;
} = {
  tab: "All",
  filters: { query: "", category: "", level: "", availability: "" },
  more: null,
  focusId: null,
};

/** A read-only look at what was remembered. */
export const exploreMemory: Readonly<typeof memory> = memory;

/** Remembers part of the Explore state for the next visit. Returns the value, for chaining into setState. */
export function rememberExplore<K extends keyof typeof memory>(key: K, value: (typeof memory)[K]) {
  memory[key] = value;
  return value;
}
