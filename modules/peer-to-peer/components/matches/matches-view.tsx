"use client";

import { Compass, Search, SlidersHorizontal, Users } from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { EmptyState, ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { refreshData, useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { cn } from "@/lib/utils";
import { RequestModal, type RequestTarget } from "@/modules/peer-to-peer/components/swaps/request-modal";
import type { SwapMatch } from "@/modules/peer-to-peer/lib/swaps";
import { BottomSheet, ChoiceRow, PillButton } from "@/shared/ui/bottom-sheet";
import { FilterBar, PageTitle, Panel } from "@/shared/ui/page-parts";
import { FullMatchCard, PartialMatchRow } from "./match-card";

const TRUST_OPTIONS = [
  { value: "0", label: "Any Trust Score" },
  { value: "40", label: "Trust 40+" },
  { value: "60", label: "Trust 60+" },
  { value: "80", label: "Trust 80+" },
];
const SORTS = [
  { value: "score", label: "Best match" },
  { value: "trust", label: "Highest trust" },
];

/** Find matches: real matches only, with filters in one short row. */
export function MatchesView() {
  const load = useCallback(() => appFetch<SwapMatch[]>("/api/matches"), []);
  const { data, error } = useApiData(load, "/api/matches");
  const [category, setCategory] = useState("");
  const [minTrust, setMinTrust] = useState("0");
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [sort, setSort] = useState("score");
  const [target, setTarget] = useState<RequestTarget | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const closeFilters = useCallback(() => setFiltersOpen(false), []);
  const activeFilters = [category, minTrust !== "0"].filter(Boolean).length;

  const categories = useMemo(() => [...new Set((data ?? []).flatMap((match) => [...match.youTeach, ...match.youLearn].map((skill) => skill.category)))].sort(), [data]);

  const shown = useMemo(() => {
    const filtered = (data ?? []).filter(
      (match) =>
        match.person.trust >= Number(minTrust) &&
        (!onlineOnly || match.person.online) &&
        (!category || [...match.youTeach, ...match.youLearn].some((skill) => skill.category === category)),
    );
    return filtered.sort((a, b) => (sort === "trust" ? b.person.trust - a.person.trust : b.score - a.score));
  }, [data, category, minTrust, onlineOnly, sort]);

  const full = shown.filter((match) => match.tier === "full");
  const partial = shown.filter((match) => match.tier === "partial");
  const request = (match: SwapMatch) => setTarget({ personId: match.person.id, personName: match.person.name, teachSkillId: match.youTeach[0]?.skillId, learnSkillId: match.youLearn[0]?.skillId });

  return (
    <>
      <PageTitle actions={<Button asChild variant="outline"><Link href="/explore"><Compass size={16} /> Browse everyone</Link></Button>} description="People whose skills fit yours. This updates when you or they change skills." phoneActions={false} title="Find matches" />

      {/* Wide screens: one filter row. */}
      <div className="max-md:hidden">
        <FilterBar sticky>
          <Select ariaLabel="Category" className="flex-1" onChange={setCategory} options={[{ value: "", label: "All categories" }, ...categories]} value={category} />
          <Select ariaLabel="Trust Score" className="w-48" onChange={setMinTrust} options={TRUST_OPTIONS} value={minTrust} />
          <Select ariaLabel="Sort" className="w-44" onChange={setSort} options={SORTS} value={sort} />
          <label className="flex h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-medium">
            <input checked={onlineOnly} className="size-4 accent-(--primary-solid)" onChange={(event) => setOnlineOnly(event.target.checked)} type="checkbox" /> Online now
          </label>
        </FilterBar>
      </div>

      {/* Phones: a slim row of pills, and the rest in a sheet. */}
      <div className="sticky top-14 z-20 -mx-3.5 mb-3 flex gap-2 overflow-x-auto bg-(--page-cool)/92 px-3.5 py-2 backdrop-blur-md [scrollbar-width:none] sm:top-16 sm:-mx-6 sm:px-6 md:hidden">
        <PillButton active={Boolean(category) || minTrust !== "0"} label="Filters" onClick={() => setFiltersOpen(true)}><SlidersHorizontal size={14} /> Filters{activeFilters ? ` · ${activeFilters}` : ""}</PillButton>
        {SORTS.map((option) => <PillButton active={sort === option.value} key={option.value} onClick={() => setSort(option.value)}>{option.label}</PillButton>)}
        <PillButton active={onlineOnly} onClick={() => setOnlineOnly((value) => !value)}><span className="size-2 rounded-full bg-(--success)" /> Online now</PillButton>
      </div>
      <BottomSheet
        footer={
          <>
            <Button onClick={() => { setCategory(""); setMinTrust("0"); setOnlineOnly(false); }} type="button" variant="outline">Clear all</Button>
            <Button onClick={closeFilters} type="button">Show results</Button>
          </>
        }
        onClose={closeFilters}
        open={filtersOpen}
        title="Filters"
      >
        <ChoiceRow onPick={setMinTrust} options={TRUST_OPTIONS} title="Trust Score" value={minTrust} />
        <ChoiceRow onPick={setCategory} options={[{ value: "", label: "All" }, ...categories.map((name) => ({ value: name, label: name }))]} title="Category" value={category} />
      </BottomSheet>

      {error && <ErrorNote message={error} />}
      {!data && !error && <RowsSkeleton label="Finding your matches" rows={4} />}
      {data && data.length === 0 && <EmptyState icon={Search} text="Add what you teach and what you want to learn, and matches appear here." title="No matches yet" />}

      {data && data.length > 0 && (
        <div className="grid gap-8">
          <section>
            <div className="mb-3 flex flex-wrap items-baseline gap-x-2">
              <h2 className="font-heading text-lg font-semibold">Full matches</h2>
              <span className="text-[13px] text-(--text-muted)">{full.length} · you each teach what the other wants</span>
            </div>
            {full.length === 0 ? (
              <p className="rounded-xl border border-dashed border-(--line-strong) p-6 text-center text-sm text-(--text-muted)">No full matches with these filters. Partial matches below can still become a swap.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{full.map((match) => <FullMatchCard key={match.person.id} match={match} onRequest={() => request(match)} />)}</div>
            )}
          </section>

          <section>
            <div className="mb-3 flex flex-wrap items-baseline gap-x-2">
              <h2 className="font-heading text-lg font-semibold">Partial matches</h2>
              <span className="text-[13px] text-(--text-muted)">{partial.length} · only one direction fits so far</span>
            </div>
            {partial.length === 0 ? (
              <EmptyState icon={Users} text="Change a filter to see more people." title="No partial matches" />
            ) : (
              <Panel className="p-0 sm:p-0">
                <ul className="divide-y divide-(--line)">{partial.map((match) => <PartialMatchRow key={match.person.id} match={match} onRequest={() => request(match)} />)}</ul>
              </Panel>
            )}
          </section>
        </div>
      )}

      <RequestModal onClose={() => setTarget(null)} onSent={() => void refreshData()} target={target} />
    </>
  );
}
