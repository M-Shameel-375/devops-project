"use client";

import { ArrowDown, ArrowUp, ArrowUpRight, Award, Briefcase, FolderGit2, GraduationCap, Mic, Pencil, Plus, Trash2, X, type LucideIcon } from "lucide-react";
import { useState, type FormEvent, type KeyboardEvent } from "react";

import { Modal } from "@/components/app-ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { MAX_PROJECTS, MAX_TAGS, normalizeUrl, PORTFOLIO_KINDS, type PortfolioItem, type PortfolioKind } from "@/shared/account/portfolio";

export const KIND_ICONS: Record<PortfolioKind, LucideIcon> = { project: FolderGit2, work: Briefcase, certificate: GraduationCap, award: Award, talk: Mic };

const TITLE_HINTS: Record<PortfolioKind, string> = {
  project: "Project name, e.g. Campus events app",
  work: "Role and place, e.g. Frontend intern at Arbisoft",
  certificate: "Certificate, e.g. AWS Cloud Practitioner",
  award: "Award, e.g. 1st place, NASA Space Apps",
  talk: "Title of the talk, article or video",
};

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

const blank = (): PortfolioItem => ({ id: crypto.randomUUID(), kind: "project", title: "", url: "", description: "", year: "", tags: [] });

/** Skills as chips: type one and press Enter or a comma. */
function TagInput({ tags, onChange }: { tags: string[]; onChange: (tags: string[]) => void }) {
  const [text, setText] = useState("");

  function add(value: string) {
    const tag = value.trim().replace(/,$/, "").slice(0, 24);
    if (tag && !tags.some((item) => item.toLowerCase() === tag.toLowerCase()) && tags.length < MAX_TAGS) onChange([...tags, tag]);
    setText("");
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      add(text);
    } else if (event.key === "Backspace" && !text && tags.length) onChange(tags.slice(0, -1));
  }

  return (
    <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-(--line-strong) bg-(--surface) px-2 py-1.5 focus-within:border-(--primary-solid) focus-within:ring-4 focus-within:ring-(--glow)">
      {tags.map((tag) => (
        <span className="inline-flex items-center gap-1 rounded-md bg-(--primary-soft) py-0.5 pr-1 pl-2 text-[13px] font-semibold text-(--on-primary-soft)" key={tag}>
          {tag}
          <button aria-label={`Remove ${tag}`} className="rounded p-0.5 hover:bg-(--surface)" onClick={() => onChange(tags.filter((item) => item !== tag))} type="button"><X size={11} /></button>
        </span>
      ))}
      {tags.length < MAX_TAGS && <input aria-label="Add a skill" className="min-w-24 flex-1 bg-transparent text-sm outline-none placeholder:text-(--text-subtle)" onBlur={() => add(text)} onChange={(event) => setText(event.target.value)} onKeyDown={handleKey} placeholder={tags.length ? "Add another" : "React, Figma… press Enter"} value={text} />}
    </div>
  );
}

/** The form for one entry, in a dialog. */
function EntryForm({ initial, onSave, onCancel }: { initial: PortfolioItem; onSave: (item: PortfolioItem) => void; onCancel: () => void }) {
  const [item, setItem] = useState(initial);
  const [error, setError] = useState("");
  const set = (patch: Partial<PortfolioItem>) => setItem((current) => ({ ...current, ...patch }));

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!item.title.trim()) return setError("Give it a title.");
    onSave({ ...item, title: item.title.trim(), url: normalizeUrl(item.url), description: item.description.trim(), year: item.year.trim() });
  }

  return (
    <form className="grid gap-4" onSubmit={submit}>
      <div aria-label="What is it?" className="flex flex-wrap gap-1.5" role="radiogroup">
        {PORTFOLIO_KINDS.map((kind) => {
          const Icon = KIND_ICONS[kind.value];
          return (
            <button aria-checked={item.kind === kind.value} className={cn("inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold transition-colors duration-150", item.kind === kind.value ? "border-(--primary-solid) bg-(--primary-solid) text-(--on-primary)" : "border-(--line) hover:border-(--primary-soft-line) hover:bg-(--primary-soft)")} key={kind.value} onClick={() => set({ kind: kind.value })} role="radio" type="button">
              <Icon size={14} /> {kind.label}
            </button>
          );
        })}
      </div>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_9rem]">
        <Input aria-label="Title" autoFocus className="h-11 font-semibold" maxLength={80} onChange={(event) => { set({ title: event.target.value }); setError(""); }} placeholder={TITLE_HINTS[item.kind]} value={item.title} />
        <Input aria-label="When" className="h-11" maxLength={20} onChange={(event) => set({ year: event.target.value })} placeholder="2025 or 2024 – now" value={item.year} />
      </div>
      {error && <p className="-mt-2 text-[13px] text-(--danger)">{error}</p>}
      <Input aria-label="Link" onChange={(event) => set({ url: event.target.value })} placeholder="Link (optional): live demo, repo, certificate" value={item.url} />
      <label className="grid gap-1">
        <textarea aria-label="Description" className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2 text-sm outline-none transition duration-150 placeholder:text-(--text-subtle) focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)" maxLength={400} onChange={(event) => set({ description: event.target.value })} placeholder="What it is, what you did, and what you learned." rows={3} value={item.description} />
        <span className="text-right text-xs text-(--text-subtle)">{item.description.length}/400</span>
      </label>
      <div className="grid gap-1.5">
        <span className="text-[13px] font-semibold text-(--text-muted)">Skills used (up to {MAX_TAGS})</span>
        <TagInput onChange={(tags) => set({ tags })} tags={item.tags} />
      </div>
      <div className="flex justify-end gap-2 border-t border-(--line) pt-4">
        <Button onClick={onCancel} type="button" variant="outline">Cancel</Button>
        <Button type="submit">Save entry</Button>
      </div>
    </form>
  );
}

/** Projects, experience and certificates as cards, with links that open. */
export function PortfolioEntries({ items, onChange }: { items: PortfolioItem[]; onChange: (items: PortfolioItem[]) => void }) {
  const [editing, setEditing] = useState<PortfolioItem | null>(null);
  const isNew = editing ? !items.some((item) => item.id === editing.id) : false;

  function move(index: number, step: -1 | 1) {
    const next = [...items];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    onChange(next);
  }

  return (
    <section className="grid gap-2.5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Projects, experience and certificates</h3>
        <span className="text-xs text-(--text-subtle)">{items.length}/{MAX_PROJECTS}</span>
      </div>
      {items.length === 0 && <p className="rounded-xl border border-dashed border-(--line-strong) p-4 text-center text-sm text-(--text-muted)">Nothing yet. Add a project you built, an internship, or a certificate.</p>}
      <ul className="grid gap-2.5">
        {items.map((item, index) => {
          const Icon = KIND_ICONS[item.kind];
          return (
            <li className="flex gap-3 rounded-xl border border-(--line) bg-(--surface) p-3.5" key={item.id}>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-(--primary-soft) text-(--on-primary-soft)"><Icon size={18} /></span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <strong className="text-base">{item.title}</strong>
                  <span className="text-[13px] text-(--text-muted)">{PORTFOLIO_KINDS.find((kind) => kind.value === item.kind)?.label}{item.year && ` · ${item.year}`}</span>
                </p>
                {item.description && <p className="mt-1 line-clamp-2 text-sm text-(--text-muted)">{item.description}</p>}
                {(item.tags.length > 0 || item.url) && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {item.tags.map((tag) => <span className="rounded-md bg-(--surface-2) px-2 py-0.5 text-xs font-semibold text-(--text-muted)" key={tag}>{tag}</span>)}
                    {item.url && <a className="inline-flex items-center gap-1 text-[13px] font-semibold text-(--primary-text) hover:underline" href={item.url} rel="noopener noreferrer" target="_blank">{host(item.url)} <ArrowUpRight size={13} /></a>}
                  </div>
                )}
              </div>
              <div className="flex shrink-0 flex-col gap-0.5 sm:flex-row sm:items-start">
                <Button aria-label="Move up" disabled={index === 0} onClick={() => move(index, -1)} size="icon-sm" type="button" variant="ghost"><ArrowUp size={14} /></Button>
                <Button aria-label="Move down" disabled={index === items.length - 1} onClick={() => move(index, 1)} size="icon-sm" type="button" variant="ghost"><ArrowDown size={14} /></Button>
                <Button aria-label={`Edit ${item.title}`} onClick={() => setEditing(item)} size="icon-sm" type="button" variant="ghost"><Pencil size={14} /></Button>
                <Button aria-label={`Remove ${item.title}`} onClick={() => onChange(items.filter((entry) => entry.id !== item.id))} size="icon-sm" type="button" variant="ghost"><Trash2 size={14} /></Button>
              </div>
            </li>
          );
        })}
      </ul>
      {items.length < MAX_PROJECTS && <Button className="w-fit" onClick={() => setEditing(blank())} size="sm" type="button" variant="outline"><Plus size={14} /> Add an entry</Button>}

      <Modal onClose={() => setEditing(null)} open={Boolean(editing)} title={isNew ? "Add to your portfolio" : "Edit entry"} wide>
        {editing && (
          <EntryForm
            initial={editing}
            key={editing.id}
            onCancel={() => setEditing(null)}
            onSave={(saved) => {
              onChange(isNew ? [...items, saved] : items.map((item) => (item.id === saved.id ? saved : item)));
              setEditing(null);
            }}
          />
        )}
      </Modal>
    </section>
  );
}
