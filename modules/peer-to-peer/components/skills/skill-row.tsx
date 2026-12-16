"use client";

import { Eye, EyeOff, Pause, Pencil, ShieldAlert, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { labelFor, listingStrength, POST_LANGUAGES, SESSION_FORMATS, SESSION_LENGTHS, SKILL_AVAILABILITY, SKILL_LEVELS, type SkillListing } from "@/modules/peer-to-peer/lib/skills";
import { Chip } from "@/shared/ui/page-parts";

interface SkillRowProps {
  item: SkillListing;
  onToggle: (item: SkillListing) => void;
  onDelete: (item: SkillListing) => void;
}

/** The post's details in one short line each. */
function detailLines(item: SkillListing) {
  const teaching = item.type === "teach";
  const times = item.availability.length ? item.availability.map((slot) => labelFor(SKILL_AVAILABILITY, slot)).join(", ") : "No times set";
  return [
    [labelFor(SKILL_LEVELS, item.level), teaching && item.years !== null ? `${item.years} ${item.years === 1 ? "year" : "years"}` : null, times].filter(Boolean).join(" · "),
    [labelFor(SESSION_FORMATS, item.format), labelFor(SESSION_LENGTHS, String(item.sessionMinutes)), item.languages.map((language) => labelFor(POST_LANGUAGES, language)).join(", ")].join(" · "),
  ];
}

/** One swap post as a wide row: the skill, the trade and its details, then how it's doing. */
export function SkillRow({ item, onToggle, onDelete }: SkillRowProps) {
  const teaching = item.type === "teach";
  const { score, tips } = listingStrength(item.type, item);
  const removed = item.moderation.status === "removed";
  const live = item.visibility === "public" && !removed;
  const exchange = item.exchange.map((skill) => skill.name);
  const stats = [
    { label: teaching ? "Want this" : "Can teach", value: item.stats.demand },
    { label: "Views", value: item.stats.views },
    { label: "Requests", value: item.stats.requests },
  ];

  return (
    <motion.li animate={{ opacity: 1, y: 0 }} className="card-interactive rounded-xl border border-(--line) bg-(--surface) shadow-(--shadow-sm)" exit={{ opacity: 0, scale: 0.98 }} initial={{ opacity: 0, y: 8 }} layout transition={{ duration: 0.2 }}>
      <Link className="grid gap-5 p-5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--primary-solid) lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start sm:p-6" href={`/skills/${item.id}`}>
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2">
            <Chip tone={teaching ? "brand" : "neutral"}>{teaching ? "I can teach" : "I want to learn"}</Chip>
            {removed ? (
              <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-(--danger)"><ShieldAlert size={13} /> Taken down</span>
            ) : live ? (
              <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-(--success)"><span className="size-1.5 rounded-full bg-(--success)" /> Live</span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-(--text-muted)"><Pause size={12} /> Paused</span>
            )}
          </div>
          <h3 className="mt-3 truncate font-heading text-[1.4rem] leading-tight font-semibold">{item.skillName}</h3>
          <p className="text-sm text-(--text-muted)">{item.category}</p>
          <p className={cn("mt-2 line-clamp-2 text-sm", item.description ? "text-(--text-muted)" : "text-(--text-subtle) italic")}>
            {item.description || (teaching ? "Add a description so learners know what to expect." : "Add a goal so teachers know how to help.")}
          </p>
        </div>

        <div className="rounded-xl bg-(--primary-soft) p-4">
          <p className="text-[13px] font-semibold text-(--on-primary-soft)">{teaching ? "In return I'd like to learn" : "In return I can teach"}</p>
          <p className={cn("mt-1 text-sm", exchange.length || item.openToAny ? "font-semibold" : "text-(--text-subtle) italic")}>
            {exchange.length ? exchange.join(", ") : item.openToAny ? "Open to anything" : teaching ? "Say what you'd like to learn back" : "Say what you can teach back"}
          </p>
          {detailLines(item).map((line) => <p className="mt-2 text-sm text-(--text-muted)" key={line}>{line}</p>)}
        </div>

        <div>
          <dl className="grid grid-cols-3 gap-2">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dd className="font-heading text-2xl font-semibold text-(--primary-text) tabular-nums">{stat.value}</dd>
                <dt className="text-[13px] text-(--text-muted)">{stat.label}</dt>
              </div>
            ))}
          </dl>
          <div className="mt-4">
            <p className="mb-1.5 flex justify-between text-[13px]"><span className="font-semibold">Post strength</span><span className="font-semibold tabular-nums">{score}%</span></p>
            <div className="h-1.5 overflow-hidden rounded-full bg-(--surface-3)">
              <span className={cn("block h-full rounded-full transition-[width] duration-500", score >= 80 ? "bg-(--primary-solid)" : "bg-(--warning)")} style={{ width: `${score}%` }} />
            </div>
            {tips[0] && <p className="mt-1.5 text-[13px] text-(--text-muted)" title={tips.join(" ")}>Tip: {tips[0]}</p>}
          </div>
        </div>
      </Link>

      <footer className="flex items-center justify-between gap-2 border-t border-(--line) px-5 py-3 sm:px-6">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-(--text-muted)">
          <Switch aria-label={item.visibility === "public" ? `Pause ${item.skillName}` : `Make ${item.skillName} live`} checked={live} disabled={removed} onCheckedChange={() => onToggle(item)} size="sm" />
          {removed ? (
            <span className="text-(--danger)" title={item.moderation.reason ?? undefined}>Taken down by an admin</span>
          ) : live ? (
            <span className="inline-flex items-center gap-1"><Eye size={14} /> Shown in matches</span>
          ) : (
            <span className="inline-flex items-center gap-1"><EyeOff size={14} /> Hidden</span>
          )}
        </label>
        <span className="flex items-center gap-1">
          <Button asChild size="icon-sm" variant="outline">
            <Link aria-label={`Edit ${item.skillName}`} href={`/skills/${item.id}/edit`} title="Edit"><Pencil size={15} /></Link>
          </Button>
          <Button aria-label={`Remove ${item.skillName}`} onClick={() => onDelete(item)} size="icon-sm" title="Remove" type="button" variant="outline"><Trash2 size={15} /></Button>
        </span>
      </footer>
    </motion.li>
  );
}
