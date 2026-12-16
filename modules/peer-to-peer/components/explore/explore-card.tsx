"use client";

import { ArrowLeftRight, ShieldCheck, Video, MessageSquare } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LevelMeter } from "@/modules/peer-to-peer/components/cards/card-parts";
import { PersonAvatar } from "@/modules/peer-to-peer/components/people/person-bits";
import type { ExploreItem } from "@/modules/peer-to-peer/lib/swaps";
import { Chip, RatingText, SkillTile } from "@/shared/ui/page-parts";
import { inReturnText } from "./listing-parts";

/**
 * One post in Explore. The whole card opens a quick look at the post; the request
 * button is quieter (outline) so a page of cards doesn't shout.
 */
export function ExploreCard({ item, onOpen, onRequest }: { item: ExploreItem; onOpen: () => void; onRequest: () => void }) {
  const teaches = item.type === "teach";
  const FormatIcon = item.format === "chat" ? MessageSquare : Video;

  return (
    <article className="group relative flex scroll-mt-40 flex-col overflow-hidden rounded-xl border border-(--line) bg-(--surface) shadow-(--shadow-sm) card-interactive data-[focused=true]:border-(--primary-solid) data-[focused=true]:ring-2 data-[focused=true]:ring-(--primary-solid)/30 sm:p-5" id={`listing-${item.listingId}`}>
      {/* Phones: a "picture" block on top, like a product card in a shopping app. */}
      <div className="relative grid h-24 place-items-center bg-(--primary-soft) sm:hidden">
        <span className="font-heading text-[1.6rem] font-semibold text-(--on-primary-soft)">{shortName(item.skill.name)}</span>
        <span className={cn("absolute top-2 left-2 rounded-full px-2 py-0.5 text-[11px] font-semibold", teaches ? "bg-(--surface) text-(--on-primary-soft)" : "bg-(--surface) text-(--text-muted)")}>{teaches ? "Offer" : "Request"}</span>
        <FormatIcon aria-hidden className="absolute top-2.5 right-2.5 text-(--on-primary-soft)/70" size={14} />
      </div>

      <div className="flex items-center justify-between max-sm:hidden">
        <Chip tone={teaches ? "brand" : "neutral"}>{teaches ? "Teaches" : "Wants to learn"}</Chip>
        <FormatIcon aria-label={item.format === "chat" ? "Chat sessions" : "Video sessions"} className="text-(--text-subtle)" size={16} />
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-0">
        <div className="flex items-center gap-3 sm:mt-4">
          <span className="max-sm:hidden"><SkillTile name={item.skill.name} /></span>
          <div className="min-w-0">
            <p className="truncate text-xs text-(--text-muted) sm:text-[13px]">{item.skill.category}</p>
            <h3 className="line-clamp-2 font-heading text-sm leading-snug font-semibold sm:truncate sm:text-lg">
              {/* The stretched button makes the whole card open the quick look. */}
              <button className="text-left after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-(--primary-solid)" onClick={onOpen} type="button">{item.skill.name}</button>
            </h3>
            <div className="mt-0.5 text-xs sm:text-[13px]"><LevelMeter level={item.skill.level} /></div>
          </div>
        </div>

        {item.description && <p className="mt-3 line-clamp-2 text-sm text-(--text-muted) max-sm:hidden">{item.description}</p>}

        <div className="mt-2.5 flex items-center gap-2 sm:mt-4 sm:gap-3 sm:border-t sm:border-(--line) sm:pt-4">
          <span className="max-sm:hidden"><PersonAvatar person={item.person} size="sm" /></span>
          <span className="grid min-w-0 flex-1">
            <strong className="truncate text-[13px] font-semibold sm:text-sm sm:font-semibold">{item.person.name}</strong>
            <span className="max-sm:hidden"><RatingText rating={item.person.rating} sessions={item.person.sessions} /></span>
          </span>
          <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-(--text-muted) sm:gap-1 sm:text-[13px]" title="Trust Score"><ShieldCheck className="size-3 sm:size-3.5" /> {Math.round(item.person.trust)}</span>
        </div>

        <p className="mt-1.5 flex items-center justify-between gap-2 text-xs sm:mt-3 sm:text-[13px]">
          <span className="shrink-0 text-(--text-muted)">{teaches ? "In return" : "Can teach"}</span>
          <span className={item.exchange.length || item.openToAny ? "truncate font-semibold text-(--primary-text)" : "truncate text-(--text-subtle) italic"}>{inReturnText(item)}</span>
        </p>

        <Button className="relative z-10 mt-4 w-full max-sm:hidden" onClick={onRequest} type="button" variant="outline">
          <ArrowLeftRight size={15} /> Request swap
        </Button>
      </div>
    </article>
  );
}

/** The skill's short name for the card picture, like "C++", "Ps" or "CSS". */
function shortName(name: string) {
  if (name.length <= 4) return name;
  const words = name.replace(/[^\p{L}\p{N}+# ]/gu, " ").split(/\s+/).filter(Boolean);
  return words.length > 1 ? words.slice(0, 2).map((word) => word[0].toUpperCase()).join("") : name.slice(0, 2);
}
