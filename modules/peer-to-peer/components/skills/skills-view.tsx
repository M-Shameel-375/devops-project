"use client";

import { Archive, BookOpenCheck, EyeOff, GraduationCap, Plus, RotateCcw, Search, Sparkles, Users } from "lucide-react";
import { AnimatePresence } from "motion/react";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { EmptyState, ErrorNote, formatDate, RowsSkeleton } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { forgetCached, useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import type { SkillListing } from "@/modules/peer-to-peer/lib/skills";
import { FilterTabs, PageTitle, Panel, StatTile } from "@/shared/ui/page-parts";
import { SkillRow } from "./skill-row";

const TABS = ["All", "Teaching", "Learning", "Paused", "Archived"] as const;
type Tab = (typeof TABS)[number];

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "demand", label: "Most in demand" },
  { value: "name", label: "Name A to Z" },
];

/** Skills the user removed. They keep their history, and can come back with one click. */
function ArchivedList({ query, onRestored }: { query: string; onRestored: () => void }) {
  const load = useCallback(() => appFetch<SkillListing[]>("/api/me/skills?archived=1"), []);
  const { data, mutate, error, loading } = useApiData(load, "/api/me/skills?archived=1");
  const search = query.trim().toLowerCase();
  const items = (data ?? []).filter((item) => !search || `${item.skillName} ${item.category}`.toLowerCase().includes(search));

  async function restore(item: SkillListing) {
    const restored = await mutate((list) => list.filter((row) => row.id !== item.id), () => appFetch(`/api/me/skills/${item.id}/restore`, { method: "POST" }), {
      success: `${item.skillName} is back in your skills.`,
    });
    if (restored !== undefined) onRestored();
  }

  if (error) return <ErrorNote message={error} />;
  if (loading && !data) return <Panel><RowsSkeleton label="Loading archived skills" rows={3} /></Panel>;
  if (items.length === 0) return <Panel><EmptyState icon={Archive} text="Skills you remove are kept here, with their history." title="Nothing archived" /></Panel>;

  return (
    <Panel className="p-0 sm:p-0">
      <ul className="divide-y divide-(--line)">
        {items.map((item) => (
          <li className="flex items-center gap-3 px-4 py-3" key={item.id}>
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--surface-3) text-(--text-muted)">{item.type === "teach" ? <Sparkles size={16} /> : <GraduationCap size={16} />}</span>
            <span className="grid min-w-0 flex-1">
              <strong className="truncate text-sm font-semibold">{item.skillName}</strong>
              <small className="text-[13px] text-(--text-muted)">{item.type === "teach" ? "Teaching" : "Learning"} · archived {item.archivedAt ? formatDate(item.archivedAt) : ""}</small>
            </span>
            <Button onClick={() => void restore(item)} size="sm" type="button" variant="outline"><RotateCcw size={14} /> Restore</Button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function SkillsView() {
  const load = useCallback(() => appFetch<SkillListing[]>("/api/me/skills"), []);
  const { data, mutate, error, loading, reload } = useApiData(load, "/api/me/skills");
  const [tab, setTab] = useState<Tab>("All");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);

  const listings = useMemo(() => data ?? [], [data]);

  const visible = useMemo(() => {
    const search = query.trim().toLowerCase();
    const filtered = listings.filter(
      (item) =>
        (tab === "All" ||
          (tab === "Teaching" && item.type === "teach") ||
          (tab === "Learning" && (item.type === "learn" || item.exchangeSkillIds.length > 0 || item.openToAny)) ||
          (tab === "Paused" && item.visibility === "hidden")) &&
        (!search || `${item.skillName} ${item.category}`.toLowerCase().includes(search)),
    );

    return [...filtered].sort((a, b) => {
      if (sort === "name") return a.skillName.localeCompare(b.skillName);
      if (sort === "demand") return b.stats.demand - a.stats.demand;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [listings, tab, query, sort]);

  function toggleVisibility(item: SkillListing) {
    const visibility = item.visibility === "public" ? "hidden" : "public";
    void mutate((list) => list.map((row) => (row.id === item.id ? { ...row, visibility } : row)), () => appFetch(`/api/me/skills/${item.id}`, { method: "PATCH", body: { visibility } }), {
      success: visibility === "public" ? `${item.skillName} is visible again.` : `${item.skillName} is now hidden.`,
    });
  }

  function askDelete(item: SkillListing) {
    setConfirm({
      title: `Remove ${item.skillName}?`,
      description: "It moves to Archived, so swaps that used it keep their history. You can restore it at any time.",
      confirmLabel: "Remove skill",
      danger: true,
      onConfirm: async () => {
        // The archive loads fresh next time, with this skill in it.
        forgetCached("/api/me/skills?archived=1");
        await mutate((list) => list.filter((row) => row.id !== item.id), () => appFetch(`/api/me/skills/${item.id}`, { method: "DELETE" }), { success: `${item.skillName} was archived.` });
      },
    });
  }

  const teaching = listings.filter((item) => item.type === "teach").length;
  const hidden = listings.filter((item) => item.visibility === "hidden").length;
  const demand = listings.filter((item) => item.type === "teach").reduce((sum, item) => sum + item.stats.demand, 0);

  return (
    <>
      <PageTitle
        actions={
          <Button asChild>
            <Link href="/skills/new">
              <Plus size={16} /> Create a swap post
            </Link>
          </Button>
        }
        description="Each post says what you teach and what you want to learn back. Matching uses both sides."
        title="My swap posts"
      />

      {error && <ErrorNote message={error} />}
      {loading && !data && (
        <Panel>
          <RowsSkeleton label="Loading your skills" rows={6} />
        </Panel>
      )}

      {data && listings.length === 0 && (
        <Panel>
          <EmptyState icon={BookOpenCheck} text="Say one thing you can teach, and what you would like to learn back. For example: teach Python, learn C++." title="No swap posts yet" />
          <div className="flex flex-wrap justify-center gap-2 pb-10">
            <Button asChild>
              <Link href="/skills/new"><Plus size={16} /> Create your first post</Link>
            </Button>
          </div>
        </Panel>
      )}

      {data && listings.length > 0 && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <StatTile icon={Sparkles} label="Teaching" note="Skills you offer" value={teaching} />
            <StatTile icon={GraduationCap} label="Learning" note="Skills you want back" value={new Set(listings.flatMap((item) => (item.type === "learn" ? [item.skillId] : item.exchangeSkillIds))).size} />
            <StatTile icon={EyeOff} label="Paused" note="Not shown to others" value={hidden} />
            <StatTile icon={Users} label="In demand" note="People want what you teach" value={demand} />
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <FilterTabs id="skills" label="Filter skills" onChange={setTab} tabs={TABS} value={tab} />
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <span className="relative min-w-0 flex-1 sm:w-56 sm:flex-none">
                <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
                <Input aria-label="Search your skills" className="h-10 pl-9" onChange={(event) => setQuery(event.target.value)} placeholder="Search" type="search" value={query} />
              </span>
              <Select ariaLabel="Sort skills" className="w-40" onChange={setSort} options={SORTS} value={sort} />
            </div>
          </div>

          {tab === "Archived" ? (
            <ArchivedList onRestored={() => void reload()} query={query} />
          ) : visible.length === 0 ? (
            <Panel>
              <EmptyState icon={Search} text="Try a different search or filter." title="No skills found" />
            </Panel>
          ) : (
            <ul className="grid gap-4">
              <AnimatePresence initial={false} mode="popLayout">
                {visible.map((item) => (
                  <SkillRow item={item} key={item.id} onDelete={askDelete} onToggle={(row) => void toggleVisibility(row)} />
                ))}
              </AnimatePresence>
            </ul>
          )}
        </>
      )}

      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />
    </>
  );
}
