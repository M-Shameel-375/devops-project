"use client";

import { ArrowUpRight, Check, Link2, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LINK_LABELS, linkKind, MAX_LINKS, normalizeUrl, type ProfileLink } from "@/shared/account/portfolio";

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

const looksLikeUrl = (value: string) => /^[^\s]+\.[^\s]{2,}/.test(value.replace(/^https?:\/\//i, ""));

/** Add or change one link. It names itself from the site ("GitHub") unless you give it a label. */
function LinkForm({ initial, onSave, onCancel }: { initial?: ProfileLink; onSave: (link: ProfileLink) => void; onCancel: () => void }) {
  const [url, setUrl] = useState(initial?.url ?? "");
  const [label, setLabel] = useState(initial?.label ?? "");
  const [error, setError] = useState("");
  const full = normalizeUrl(url);
  const site = url.trim() && looksLikeUrl(url.trim()) ? LINK_LABELS[linkKind(full)] : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!looksLikeUrl(url.trim())) return setError("Paste a full link, like github.com/you.");
    onSave({ url: full, label: label.trim() || site || "Website" });
  }

  return (
    <form className="grid gap-2 rounded-xl border border-(--primary-soft-line) bg-(--primary-soft)/40 p-3" onSubmit={submit}>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Input aria-label="Link" autoFocus onChange={(event) => { setUrl(event.target.value); setError(""); }} placeholder="github.com/you" value={url} />
        <Input aria-label="Label" maxLength={40} onChange={(event) => setLabel(event.target.value)} placeholder={site ?? "Label (optional)"} value={label} />
      </div>
      {error ? <p className="text-[13px] text-(--danger)">{error}</p> : site && <p className="text-[13px] text-(--text-muted)">Shows as <strong className="font-semibold text-(--text)">{label.trim() || site}</strong> · {host(full)}</p>}
      <div className="flex justify-end gap-1.5">
        <Button onClick={onCancel} size="sm" type="button" variant="ghost"><X size={14} /> Cancel</Button>
        <Button size="sm" type="submit"><Check size={14} /> {initial ? "Save link" : "Add link"}</Button>
      </div>
    </form>
  );
}

/** Your links as cards you can open, with edit and remove. */
export function PortfolioLinks({ links, onChange }: { links: ProfileLink[]; onChange: (links: ProfileLink[]) => void }) {
  const [editing, setEditing] = useState<number | "new" | null>(null);

  return (
    <section className="grid gap-2.5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Links</h3>
        <span className="text-xs text-(--text-subtle)">{links.length}/{MAX_LINKS}</span>
      </div>
      {links.length === 0 && editing === null && <p className="rounded-xl border border-dashed border-(--line-strong) p-4 text-center text-sm text-(--text-muted)">Add your GitHub, LinkedIn or website, so people can see your work.</p>}
      <ul className="grid gap-2 sm:grid-cols-2">
        {links.map((link, index) =>
          editing === index ? (
            <li className="sm:col-span-2" key={`${index}-${link.url}`}>
              <LinkForm
                initial={link}
                onCancel={() => setEditing(null)}
                onSave={(next) => {
                  onChange(links.map((item, at) => (at === index ? next : item)));
                  setEditing(null);
                }}
              />
            </li>
          ) : (
            <li className="group flex items-center gap-2 rounded-xl border border-(--line) bg-(--surface) p-2 pl-3 transition-colors duration-150 hover:border-(--primary-soft-line)" key={`${index}-${link.url}`}>
              <a className="flex min-w-0 flex-1 items-center gap-2.5" href={link.url} rel="noopener noreferrer" target="_blank" title={`Open ${link.url}`}>
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)"><Link2 size={15} /></span>
                <span className="grid min-w-0">
                  <strong className="truncate text-sm group-hover:underline">{link.label || LINK_LABELS[linkKind(link.url)]}</strong>
                  <small className="truncate text-xs text-(--text-muted)">{host(link.url)}</small>
                </span>
                <ArrowUpRight className="shrink-0 text-(--text-subtle)" size={15} />
              </a>
              <Button aria-label={`Edit ${link.label}`} onClick={() => setEditing(index)} size="icon-sm" type="button" variant="ghost"><Pencil size={14} /></Button>
              <Button aria-label={`Remove ${link.label}`} onClick={() => onChange(links.filter((_, at) => at !== index))} size="icon-sm" type="button" variant="ghost"><Trash2 size={14} /></Button>
            </li>
          ),
        )}
      </ul>
      {editing === "new" ? (
        <LinkForm
          onCancel={() => setEditing(null)}
          onSave={(link) => {
            onChange([...links, link]);
            setEditing(null);
          }}
        />
      ) : (
        links.length < MAX_LINKS && <Button className="w-fit" onClick={() => setEditing("new")} size="sm" type="button" variant="outline"><Plus size={14} /> Add a link</Button>
      )}
    </section>
  );
}
