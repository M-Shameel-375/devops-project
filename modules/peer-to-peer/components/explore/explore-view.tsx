"use client";

import { Compass, Loader2, Plus } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { EmptyState, ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { refreshData, useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import type { SkillCatalog } from "@/modules/peer-to-peer/lib/skills";
import type { ExploreItem } from "@/modules/peer-to-peer/lib/swaps";
import { PersonDrawer } from "@/modules/peer-to-peer/components/people/person-drawer";
import { RequestModal, type RequestTarget } from "@/modules/peer-to-peer/components/swaps/request-modal";
import { FilterTabs, PageTitle } from "@/shared/ui/page-parts";
import { ExploreCard } from "./explore-card";
import { ExploreFilters, type ExploreFilterValues } from "./explore-filters";
import { EXPLORE_TABS, exploreMemory, rememberExplore, type ExploreTab, type MorePages } from "./explore-memory";
import { QuickView } from "./listing-parts";

const TAB_TYPES: Record<ExploreTab, string> = { All: "all", Offers: "teach", Requests: "learn" };
const SEARCH_DELAY_MS = 300;

interface FeedPage {
  items: ExploreItem[];
  nextCursor: string | null;
}

export const requestTargetFor = (item: ExploreItem): RequestTarget => ({
  personId: item.person.id,
  personName: item.person.name,
  ...(item.type === "teach" ? { learnSkillId: item.skill.skillId } : { teachSkillId: item.skill.skillId }),
});

/** Explore: filters pinned on top, then a grid of cards from the live feed. */
export function ExploreView({ initialPersonId }: { initialPersonId?: string }) {
  // Starts where you left it, so coming back from a post keeps your filters and place.
  const [tab, setTabState] = useState<ExploreTab>(exploreMemory.tab);
  const [filters, setFiltersState] = useState<ExploreFilterValues>(exploreMemory.filters);
  const [search, setSearch] = useState(exploreMemory.filters.query.trim());
  const [more, setMoreState] = useState<MorePages | null>(exploreMemory.more);
  const [loadingMore, setLoadingMore] = useState(false);
  const [preview, setPreview] = useState<ExploreItem | null>(null);
  const [target, setTarget] = useState<RequestTarget | null>(null);
  // A link like /explore?person=… opens that member straight away.
  const [personId, setPersonId] = useState<string | null>(initialPersonId ?? null);

  const setTab = (value: ExploreTab) => setTabState(rememberExplore("tab", value));
  const setFilters = (value: ExploreFilterValues) => setFiltersState(rememberExplore("filters", value));
  const setMore = (value: MorePages | null) => setMoreState(rememberExplore("more", value));

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(filters.query.trim()), SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [filters.query]);

  const params = useMemo(() => {
    const values = new URLSearchParams({ type: TAB_TYPES[tab] });
    if (search) values.set("q", search);
    if (filters.category) values.set("category", filters.category);
    if (filters.level) values.set("level", filters.level);
    if (filters.availability) values.set("availability", filters.availability);
    return values.toString();
  }, [tab, search, filters.category, filters.level, filters.availability]);

  // The first page is cached, so Explore opens at once on a second visit and refreshes quietly.
  const load = useCallback(() => appFetch<FeedPage>(`/api/explore?${params}`), [params]);
  const { data, error } = useApiData(load, `explore-page?${params}`);
  const loadCatalog = useCallback(() => appFetch<SkillCatalog>("/api/me/skills/catalog"), []);
  const { data: catalog } = useApiData(loadCatalog, "/api/me/skills/catalog");

  const extra = more?.params === params ? more : null;
  const cursor = extra ? extra.cursor : (data?.nextCursor ?? null);
  const firstPage = data?.items ?? [];
  const seen = new Set(firstPage.map((item) => item.listingId));
  const items = [...firstPage, ...(extra?.items ?? []).filter((item) => !seen.has(item.listingId))];

  // Back from a post: scroll to its card and mark it for a moment.
  useEffect(() => {
    const id = exploreMemory.focusId;
    if (!id || !data) return;
    const card = document.getElementById(`listing-${id}`);
    if (!card) return;
    rememberExplore("focusId", null);
    card.scrollIntoView({ block: "center" });
    card.dataset.focused = "true";
    const timer = window.setTimeout(() => delete card.dataset.focused, 1600);
    return () => window.clearTimeout(timer);
  }, [data]);

  async function loadMore() {
    if (!cursor) return;
    setLoadingMore(true);
    try {
      const page = await appFetch<FeedPage>(`/api/explore?${params}&cursor=${encodeURIComponent(cursor)}`);
      setMore({ params, items: [...(extra?.items ?? []), ...page.items], cursor: page.nextCursor });
    } finally {
      setLoadingMore(false);
    }
  }

  function openPreview(item: ExploreItem) {
    rememberExplore("focusId", item.listingId);
    setPreview(item);
  }

  return (
    <>
      <PageTitle actions={<Button asChild variant="outline"><Link href="/skills/new"><Plus size={16} /> Add a skill</Link></Button>} description="Browse what other members can teach and want to learn." phoneActions={false} title="Explore" />

      <ExploreFilters categories={(catalog?.categories ?? []).map((item) => item.name)} onChange={setFilters} onTab={setTab} tab={tab} values={filters} />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 max-sm:[&>div]:w-full max-sm:[&>div]:justify-between sm:mb-4">
        <h2 className="font-heading text-lg font-semibold max-sm:hidden">Skills from the community</h2>
        <div className="flex items-center gap-3">
          <span className="text-[13px] text-(--text-muted) sm:text-[13px]">{data ? `${items.length}${cursor ? "+" : ""} listings` : ""}</span>
          <Link className="inline-flex items-center gap-1 text-[13px] font-semibold text-(--primary-text) sm:hidden" href="/skills/new"><Plus size={14} /> Add a skill</Link>
          <span className="max-sm:hidden"><FilterTabs id="explore-tabs" label="Which posts" onChange={setTab} tabs={EXPLORE_TABS} value={tab} /></span>
        </div>
      </div>

      {error && <ErrorNote message={error} />}
      {!data && !error && <RowsSkeleton label="Loading listings" rows={6} />}
      {data && items.length === 0 && <EmptyState icon={Compass} text="Try another search, or clear a filter." title="No listings match" />}

      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-3">
        {items.map((item) => (
          <ExploreCard item={item} key={item.listingId} onOpen={() => openPreview(item)} onRequest={() => setTarget(requestTargetFor(item))} />
        ))}
      </div>

      {cursor && (
        <div className="mt-6 flex justify-center">
          <Button disabled={loadingMore} onClick={() => void loadMore()} type="button" variant="outline">
            {loadingMore && <Loader2 className="animate-spin" size={15} />} Show more
          </Button>
        </div>
      )}
      {data && !cursor && items.length > 0 && <p className="mt-6 text-center text-[13px] text-(--text-subtle)">You&apos;ve reached the end.</p>}

      <QuickView
        item={preview}
        onClose={() => setPreview(null)}
        onRequest={(item) => {
          setPreview(null);
          setTarget(requestTargetFor(item));
        }}
      />
      <RequestModal onClose={() => setTarget(null)} onSent={() => void refreshData()} target={target} />
      <PersonDrawer onClose={() => setPersonId(null)} onRequest={() => setPersonId(null)} personId={personId} />
    </>
  );
}
