"use client";

import { BookOpenCheck, CornerDownLeft, GraduationCap, MessagesSquare, Plus, Search, Sparkles, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";

import { appFetch } from "@/lib/app-api";
import type { SkillCatalog, SkillListing } from "@/modules/peer-to-peer/lib/skills";
import { cn } from "@/lib/utils";
import type { ExploreItem } from "@/modules/peer-to-peer/lib/swaps";
import { NAV_SECTIONS } from "./nav-config";

interface SearchItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  href: string;
  icon: LucideIcon;
  /** Extra words that should match, but aren't shown. */
  keywords?: string;
}

interface SearchData {
  listings: SkillListing[];
  catalog: SkillCatalog["skills"];
  people: ExploreItem[];
}

const GROUP_LIMIT = 5;

const subscribeNever = () => () => undefined;

const PAGES: SearchItem[] = NAV_SECTIONS.flatMap((section) => section.items)
  .filter((item) => !item.soon)
  .map((item) => ({ id: `page-${item.href}`, group: "Pages", label: item.label, href: item.href, icon: item.icon, keywords: "account settings" }));

const ACTIONS: SearchItem[] = [
  { id: "action-post", group: "Actions", label: "Create a swap post", href: "/skills/new", icon: Plus, keywords: "add create offer request teach learn skill" },
];

function buildItems(data: SearchData | null): SearchItem[] {
  if (!data) return [...ACTIONS, ...PAGES];

  const listed = new Set(data.listings.map((item) => item.skillId));

  return [
    ...ACTIONS,
    ...data.listings.map((item) => ({
      id: `listing-${item.id}`,
      group: "My skills",
      label: item.skillName,
      hint: item.type === "teach" ? "Teaching" : "Learning",
      href: `/skills/${item.id}`,
      icon: item.type === "teach" ? Sparkles : GraduationCap,
      keywords: item.category,
    })),
    ...[...new Map(data.people.map((item) => [item.person.id, item])).values()].map((item) => ({
      id: `person-${item.person.id}`,
      group: "People",
      label: item.person.name,
      hint: data.people.filter((other) => other.person.id === item.person.id).map((other) => other.skill.name).slice(0, 3).join(", "),
      href: `/explore?person=${item.person.id}`,
      icon: MessagesSquare,
      keywords: data.people.filter((other) => other.person.id === item.person.id).map((other) => `${other.skill.name} ${other.skill.category}`).join(" "),
    })),
    ...PAGES,
    ...data.catalog
      .filter((skill) => !listed.has(skill.id))
      .map((skill) => ({
        id: `skill-${skill.id}`,
        group: "Add a skill",
        label: skill.name,
        hint: skill.category,
        href: `/skills/new?skill=${skill.id}`,
        icon: BookOpenCheck,
        keywords: skill.category,
      })),
  ];
}

/** Searches the whole signed-in app. Opens from the top bar, or with Ctrl K. */
export function GlobalSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [data, setData] = useState<SearchData | null>(null);
  const loadStarted = useRef(false);
  const listRef = useRef<HTMLUListElement>(null);
  const isClient = useSyncExternalStore(subscribeNever, () => true, () => false);

  const openSearch = useCallback(() => {
    setQuery("");
    setActiveIndex(0);
    setOpen(true);

    if (loadStarted.current) return;
    loadStarted.current = true;

    void Promise.allSettled([appFetch<SkillListing[]>("/api/me/skills"), appFetch<SkillCatalog>("/api/me/skills/catalog"), appFetch<{ items: ExploreItem[] }>("/api/explore")]).then(([listings, catalog, people]) =>
      setData({
        listings: listings.status === "fulfilled" ? listings.value : [],
        catalog: catalog.status === "fulfilled" ? catalog.value.skills : [],
        people: people.status === "fulfilled" ? people.value.items : [],
      }),
    );
  }, []);

  useEffect(() => {
    function handleShortcut(event: globalThis.KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSearch();
      }
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [openSearch]);

  const results = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const all = buildItems(data);
    const counts = new Map<string, number>();

    return all.filter((item) => {
      // With nothing typed, show only what's quick to reach.
      if (words.length === 0 && item.group !== "Actions" && item.group !== "Pages") return false;

      const text = `${item.label} ${item.hint ?? ""} ${item.keywords ?? ""}`.toLowerCase();
      if (!words.every((word) => text.includes(word))) return false;

      const count = counts.get(item.group) ?? 0;
      counts.set(item.group, count + 1);
      return count < GROUP_LIMIT;
    });
  }, [data, query]);

  const active = Math.min(activeIndex, Math.max(0, results.length - 1));

  function go(item: SearchItem | undefined) {
    if (!item) return;

    setOpen(false);
    router.push(item.href);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = results.length ? (active + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length : 0;

      setActiveIndex(next);
      listRef.current?.querySelector(`[data-index="${next}"]`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(results[active]);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <>
      <button
        aria-label="Search Skill-Verse"
        className="flex h-9 w-9 shrink-0 items-center justify-center gap-2 rounded-lg border-(--line) text-sm text-(--text-subtle) transition-colors duration-150 hover:bg-(--surface-2) hover:text-(--text) focus-visible:outline-2 focus-visible:outline-(--primary-solid) sm:w-64 sm:justify-start sm:border sm:bg-(--surface) sm:px-3 lg:w-80"
        onClick={openSearch}
        type="button"
      >
        <Search className="shrink-0" size={16} />
        <span className="hidden truncate sm:inline">Search skills, people, pages</span>
        <kbd className="ml-auto hidden rounded border border-(--line) px-1.5 py-0.5 font-sans text-[11px] font-semibold lg:inline">Ctrl K</kbd>
      </button>

      {isClient && createPortal(
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-80 px-4 pt-[10vh] text-(--text)">
            <motion.button
              animate={{ opacity: 1 }}
              aria-label="Close search"
              className="absolute inset-0 bg-(--overlay) backdrop-blur-sm"
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              transition={{ duration: 0.15 }}
              type="button"
            />
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              aria-label="Search"
              aria-modal="true"
              className="relative mx-auto flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-(--line) bg-(--surface) shadow-(--shadow-lg)"
              exit={{ opacity: 0, y: -6 }}
              initial={{ opacity: 0, y: -6 }}
              role="dialog"
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex shrink-0 items-center gap-3 border-b border-(--line) px-4">
                <Search className="shrink-0 text-(--text-subtle)" size={17} />
                <input
                  aria-activedescendant={results[active] ? `search-${results[active].id}` : undefined}
                  aria-autocomplete="list"
                  aria-controls="search-results"
                  aria-expanded="true"
                  aria-label="Search"
                  autoFocus
                  className="h-13 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-(--text-subtle)"
                  maxLength={80}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Search skills, people, pages"
                  role="combobox"
                  value={query}
                />
                <kbd className="hidden rounded border border-(--line) px-1.5 py-0.5 font-sans text-[11px] font-semibold text-(--text-subtle) sm:inline">Esc</kbd>
              </div>

              <ul className="min-h-0 flex-1 overflow-y-auto p-1.5" id="search-results" ref={listRef} role="listbox">
                {results.map((item, index) => {
                  const Icon = item.icon;
                  const showGroup = index === 0 || results[index - 1].group !== item.group;

                  return (
                    <li key={item.id} role="presentation">
                      {showGroup && <p className="px-2.5 pt-2.5 pb-1 text-xs font-semibold text-(--text-subtle)">{item.group}</p>}
                      <button
                        aria-selected={index === active}
                        className={cn("flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors duration-100", index === active && "bg-(--surface-2)")}
                        data-index={index}
                        id={`search-${item.id}`}
                        onClick={() => go(item)}
                        onMouseEnter={() => setActiveIndex(index)}
                        role="option"
                        tabIndex={-1}
                        type="button"
                      >
                        <span className="grid size-8 shrink-0 place-items-center rounded-md bg-(--surface-3) text-(--text-muted)"><Icon size={15} /></span>
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.label}</span>
                        {item.hint && <small className="hidden max-w-40 truncate text-xs text-(--text-subtle) sm:inline">{item.hint}</small>}
                        {index === active && <CornerDownLeft className="hidden shrink-0 text-(--text-subtle) sm:inline" size={14} />}
                      </button>
                    </li>
                  );
                })}

                {results.length === 0 && (
                  <li className="px-4 py-10 text-center" role="presentation">
                    <strong className="block text-sm font-semibold">Nothing found</strong>
                    <span className="mt-0.5 block text-[13px] text-(--text-muted)">Try a skill, a person or a page name.</span>
                  </li>
                )}
              </ul>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body,
      )}
    </>
  );
}
