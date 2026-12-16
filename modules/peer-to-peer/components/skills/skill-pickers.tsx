"use client";

import { Check, Plus, Search, X } from "lucide-react";
import { useMemo, useState } from "react";

import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_EXCHANGE_SKILLS, type SkillCatalog } from "@/modules/peer-to-peer/lib/skills";
import { cn } from "@/lib/utils";

export interface PickedSkill {
  id?: string;
  name: string;
  category?: string;
}

export const SUGGESTED_COUNT = 8;

export function SkillPicker({ catalog, picked, onPick, categoryId, onCategory }: { catalog: SkillCatalog; picked: PickedSkill | null; onPick: (skill: PickedSkill | null) => void; categoryId: string; onCategory: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();

  const results = useMemo(
    () => (search ? catalog.skills.filter((skill) => `${skill.name} ${skill.category}`.toLowerCase().includes(search)).slice(0, 8) : catalog.skills.slice(0, SUGGESTED_COUNT)),
    [catalog, search],
  );
  const exact = catalog.skills.some((skill) => skill.name.toLowerCase() === search);

  if (picked) {
    return (
      <div className="grid gap-3">
        <div className="flex items-center justify-between gap-3 rounded-lg border border-(--primary-solid) bg-(--primary-soft) px-3 py-2.5">
          <span className="grid min-w-0">
            <strong className="truncate text-sm font-semibold">{picked.name}</strong>
            <small className="text-[13px] text-(--text-muted)">{picked.category ?? "New skill"}</small>
          </span>
          <Button aria-label="Choose a different skill" onClick={() => onPick(null)} size="icon-sm" type="button" variant="ghost">
            <X size={15} />
          </Button>
        </div>
        {!picked.id && (
          <Select label="Which category fits best?" onChange={onCategory} options={[{ value: "", label: "Choose a category" }, ...catalog.categories.map((category) => ({ value: category.id, label: category.name }))]} value={categoryId} />
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-2.5">
      <span className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
        <Input aria-label="Search for a skill" autoFocus className="pl-9" maxLength={50} onChange={(event) => setQuery(event.target.value)} placeholder="Search, for example Python or Public Speaking" value={query} />
      </span>
      {!search && <p className="text-xs font-semibold text-(--text-subtle)">Popular</p>}
      <div className="flex flex-wrap gap-1.5">
        {results.map((skill) => (
          <button
            className="rounded-md border border-(--line-strong) px-2.5 py-1.5 text-[13px] font-medium transition-colors duration-150 hover:border-(--primary-solid) hover:bg-(--primary-soft) hover:text-(--on-primary-soft)"
            key={skill.id}
            onClick={() => onPick({ id: skill.id, name: skill.name, category: skill.category })}
            type="button"
          >
            {skill.name}
          </button>
        ))}
        {search.length >= 2 && !exact && (
          <button className="inline-flex items-center gap-1 rounded-md border border-dashed border-(--line-strong) px-2.5 py-1.5 text-[13px] font-semibold text-(--primary-text) transition-colors duration-150 hover:border-(--primary-solid)" onClick={() => onPick({ name: query.trim() })} type="button">
            <Plus size={13} /> Add &ldquo;{query.trim()}&rdquo;
          </button>
        )}
      </div>
    </div>
  );
}

/** Picks several catalog skills for the exchange, with quick picks from the user's own posts. */
export function ExchangePicker({ catalog, selected, onChange, exclude, suggestions }: { catalog: SkillCatalog; selected: string[]; onChange: (ids: string[]) => void; exclude?: string; suggestions: string[] }) {
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const byId = useMemo(() => new Map(catalog.skills.map((skill) => [skill.id, skill])), [catalog]);
  const full = selected.length >= MAX_EXCHANGE_SKILLS;

  const results = useMemo(() => {
    const pool = search
      ? catalog.skills.filter((skill) => `${skill.name} ${skill.category}`.toLowerCase().includes(search))
      : suggestions.flatMap((id) => byId.get(id) ?? []);
    return pool.filter((skill) => skill.id !== exclude && !selected.includes(skill.id)).slice(0, 8);
  }, [catalog, search, suggestions, byId, exclude, selected]);

  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);

  return (
    <div className="grid gap-2.5">
      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {selected.map((id) => (
            <li key={id}>
              <button className="inline-flex items-center gap-1 rounded-md border border-(--primary-solid) bg-(--primary-soft) px-2.5 py-1.5 text-[13px] font-semibold text-(--on-primary-soft)" onClick={() => toggle(id)} title="Remove" type="button">
                {byId.get(id)?.name ?? "Skill"} <X size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <span className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
        <Input aria-label="Search skills for the exchange" className="pl-9" disabled={full} maxLength={50} onChange={(event) => setQuery(event.target.value)} placeholder={full ? `Up to ${MAX_EXCHANGE_SKILLS} skills` : "Search skills"} value={query} />
      </span>

      {!search && results.length > 0 && <p className="text-xs font-semibold text-(--text-subtle)">From your other posts</p>}
      {results.length > 0 && !full && (
        <div className="flex flex-wrap gap-1.5">
          {results.map((skill) => (
            <button className="inline-flex items-center gap-1 rounded-md border border-(--line-strong) px-2.5 py-1.5 text-[13px] font-medium transition-colors duration-150 hover:border-(--primary-solid) hover:bg-(--primary-soft)" key={skill.id} onClick={() => { toggle(skill.id); setQuery(""); }} type="button">
              <Plus size={12} /> {skill.name}
            </button>
          ))}
        </div>
      )}
      {search && results.length === 0 && <p className="text-[13px] text-(--text-muted)">No catalog skill matches. Add it as its own post first, then pick it here.</p>}
    </div>
  );
}

export function ChoiceChips<T extends string>({ options, selected, onToggle, label }: { options: readonly { value: T; label: string }[]; selected: readonly T[]; onToggle: (value: T) => void; label: string }) {
  return (
    <div aria-label={label} className="flex flex-wrap gap-1.5" role="group">
      {options.map((option) => {
        const active = selected.includes(option.value);

        return (
          <button
            aria-pressed={active}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-(--primary-solid)",
              active ? "border-(--primary-solid) bg-(--primary-soft) text-(--on-primary-soft)" : "border-(--line-strong) hover:bg-(--surface-2)",
            )}
            key={option.value}
            onClick={() => onToggle(option.value)}
            type="button"
          >
            {active && <Check size={13} strokeWidth={3} />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
