"use client";

import { ArrowLeftRight, ArrowRight, CalendarClock, Clock, Gauge, Languages, MessageSquare, ShieldCheck, Video } from "lucide-react";
import Link from "next/link";

import { Modal } from "@/components/app-ui/modal";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { labelFor, POST_LANGUAGES, SESSION_FORMATS, SESSION_LENGTHS, SKILL_AVAILABILITY, SKILL_LEVELS } from "@/modules/peer-to-peer/lib/skills";
import type { ExploreItem, ProfilePost } from "@/modules/peer-to-peer/lib/swaps";
import { PersonAvatar } from "@/modules/peer-to-peer/components/people/person-bits";
import { Chip, RatingText, SkillTile } from "@/shared/ui/page-parts";

type Post = ExploreItem | ProfilePost;

/** What the person wants back, in a few words. */
export function inReturnText(post: Post, limit = 2) {
  if (post.exchange.length) return post.exchange.slice(0, limit).map((skill) => skill.name).join(", ") + (post.exchange.length > limit ? ` +${post.exchange.length - limit}` : "");
  return post.openToAny ? "Open to offers" : "Not set yet";
}

/** The post's details as label and value pairs. */
export function listingFacts(post: Post) {
  const level = labelFor(SKILL_LEVELS, post.skill.level);
  const years = post.type === "teach" && post.years !== null ? ` · ${post.years} ${post.years === 1 ? "year" : "years"}` : "";
  return [
    { icon: Gauge, label: "Level", value: `${level}${years}` },
    { icon: CalendarClock, label: "Free", value: post.skill.availability.length ? post.skill.availability.map((slot) => labelFor(SKILL_AVAILABILITY, slot)).join(", ") : "Not set" },
    { icon: post.format === "chat" ? MessageSquare : Video, label: "Sessions", value: labelFor(SESSION_FORMATS, post.format) },
    { icon: Clock, label: "Length", value: labelFor(SESSION_LENGTHS, String(post.sessionMinutes)) },
    { icon: Languages, label: "Language", value: post.languages.length ? post.languages.map((language) => labelFor(POST_LANGUAGES, language)).join(", ") : "Any" },
  ];
}

export function FactGrid({ post, className }: { post: Post; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-2 sm:grid-cols-3", className)}>
      {listingFacts(post).map(({ icon: Icon, label, value }) => (
        <div className="rounded-xl bg-(--surface-2) px-3 py-2.5" key={label}>
          <dt className="flex items-center gap-1.5 text-xs text-(--text-muted)"><Icon size={13} /> {label}</dt>
          <dd className="mt-0.5 text-sm font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The trade in one box: what they teach or want, and what they'd like back. */
export function TradeBox({ post }: { post: Post }) {
  const teaches = post.type === "teach";
  const back = inReturnText(post, 6);
  return (
    <div className="flex items-center gap-3 rounded-xl border border-(--primary-soft-line) bg-(--primary-soft) px-4 py-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--surface) text-(--primary-text)"><ArrowLeftRight size={16} /></span>
      <p className="min-w-0 text-sm">
        <span className="block text-xs font-semibold text-(--on-primary-soft)">{teaches ? "In return they'd like to learn" : "In return they can teach"}</span>
        <strong className={cn(post.exchange.length || post.openToAny ? "" : "font-normal text-(--text-subtle) italic")}>{back}</strong>
      </p>
    </div>
  );
}

/** A quick look at a post from Explore, with the way on to its page or a request. */
export function QuickView({ item, onClose, onRequest }: { item: ExploreItem | null; onClose: () => void; onRequest: (item: ExploreItem) => void }) {
  const page = item ? `/explore/${item.listingId}` : "";
  return (
    <Modal description={item ? `${item.type === "teach" ? "Teaches" : "Wants to learn"} · ${item.skill.category}` : undefined} onClose={onClose} open={Boolean(item)} title={item?.skill.name ?? ""} wide>
      {item && (
        <div className="grid gap-4">
          <div className="flex items-center gap-3">
            <SkillTile name={item.skill.name} />
            <Chip tone={item.type === "teach" ? "brand" : "neutral"}>{item.type === "teach" ? "Offer" : "Request"}</Chip>
          </div>
          <p className={cn("text-sm leading-relaxed wrap-anywhere", item.description ? "text-(--text)" : "text-(--text-subtle) italic")}>{item.description || "No description yet."}</p>
          <FactGrid post={item} />
          <TradeBox post={item} />
          <Link className="flex items-center gap-3 rounded-xl border border-(--line) p-3 transition-colors duration-150 hover:bg-(--surface-2)" href={`/people/${item.person.username}`}>
            <PersonAvatar person={item.person} />
            <span className="grid min-w-0 flex-1">
              <strong className="truncate text-sm">{item.person.name}</strong>
              <RatingText rating={item.person.rating} sessions={item.person.sessions} />
            </span>
            <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-(--text-muted)" title="Trust Score"><ShieldCheck size={14} /> {Math.round(item.person.trust)}</span>
          </Link>
          <div className="grid gap-2 border-t border-(--line) pt-4 sm:grid-cols-2">
            <Button asChild variant="outline">
              <Link href={page}>More details <ArrowRight size={15} /></Link>
            </Button>
            <Button onClick={() => onRequest(item)} type="button"><ArrowLeftRight size={15} /> Request swap</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
