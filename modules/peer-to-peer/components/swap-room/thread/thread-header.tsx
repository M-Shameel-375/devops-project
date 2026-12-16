"use client";

import { ArrowLeft, BellOff, CalendarPlus, Search, Sparkles, Star, Video } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ConversationSummary } from "@/shared/chat/chat";
import { ProgressRing } from "../room-panel";
import { HeaderMenu, type HeaderMenuActions } from "./header-menu";

interface ThreadHeaderProps {
  summary: ConversationSummary;
  avatar: ReactNode;
  typing: boolean;
  muted: boolean;
  hidden: boolean;
  /** Which side-panel view is showing, if any. */
  panelView: "room" | "ai" | null;
  planPercent: number;
  sessionNeedsReply: boolean;
  onBack: () => void;
  onTogglePanel: (view: "room" | "ai") => void;
  menu: HeaderMenuActions;
  /** Set when there's more than one skill swap with this person, like "2 swaps: Python ⇄ Android · React ⇄ Figma". */
  swapsLine?: string | null;
}

/** The chat's top bar: who you're talking to, and the call, AI, plan and menu buttons. */
export function ThreadHeader({ summary, avatar, typing, muted, hidden, panelView, planPercent, sessionNeedsReply, onBack, onTogglePanel, menu, swapsLine }: ThreadHeaderProps) {
  const { id, person } = summary;
  const open = summary.state === "open";
  const hasSwap = Boolean(summary.swapRequestId);
  const status = typing ? (
    <span className="font-medium text-(--primary-text)">typing…</span>
  ) : swapsLine ? (
    `${person.online ? "Online · " : ""}${swapsLine}`
  ) : summary.youTeach && summary.youLearn ? (
    `${person.online ? "Online · " : ""}${summary.youTeach} ⇄ ${summary.youLearn}`
  ) : person.online ? (
    "Online"
  ) : (
    "Swap partner"
  );

  return (
    <header className={cn("flex h-14 shrink-0 items-center gap-1.5 border-b border-(--line) bg-(--surface) px-1.5 sm:h-16 sm:gap-2 sm:px-4", hidden && "hidden")}>
      <Button aria-label="Back to conversations" className="md:hidden" onClick={onBack} size="icon-sm" type="button" variant="ghost">
        <ArrowLeft size={18} />
      </Button>
      <button className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-(--primary-solid)" onClick={menu.onProfile} type="button">
        {avatar}
        <span className="grid min-w-0">
          <strong className="truncate text-sm font-semibold">{person.name}</strong>
          <small className="truncate text-[13px] text-(--text-muted)">{status}</small>
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-1">
        {muted && <BellOff aria-label="Muted" className="mr-1 text-(--text-subtle)" size={15} />}
        <Button aria-label="Search in chat" className="hidden sm:inline-flex" onClick={menu.onSearch} size="icon-sm" title="Search in chat" type="button" variant="ghost">
          <Search size={17} />
        </Button>
        {hasSwap && (
          <>
            {/* Phones get the call as a plain icon, the way messaging apps show it. */}
            <Button asChild className="sm:hidden" size="icon-sm" variant="ghost">
              <Link aria-label="Start a video call" href={`/call/chat-${id}`}>
                <Video size={19} />
              </Link>
            </Button>
            <Button asChild className="hidden sm:inline-flex" size="sm" variant="outline">
              <Link href={`/call/chat-${id}`} title={open ? "Start a video call" : "This chat is closed"}>
                <Video size={15} /> <span className="hidden md:inline">Call</span>
              </Link>
            </Button>
            <Button aria-expanded={panelView === "ai"} aria-label="Open Skill-Verse AI" className={cn(panelView === "ai" && "bg-(--primary-soft) text-(--on-primary-soft)")} onClick={() => onTogglePanel("ai")} size="icon-sm" title="Skill-Verse AI: notes, plans and summaries of this chat" type="button" variant="ghost">
              <Sparkles size={17} />
            </Button>
            <Button aria-label="Schedule a session" className="hidden sm:inline-flex" disabled={!open} onClick={menu.onSchedule} size="icon-sm" title="Schedule a session" type="button" variant="ghost">
              <CalendarPlus size={17} />
            </Button>
            <Button aria-label="Leave a review" className="hidden sm:inline-flex" onClick={menu.onReview} size="icon-sm" title="Reviews" type="button" variant="ghost">
              <Star size={17} />
            </Button>
            <Button
              aria-expanded={panelView === "room"}
              aria-label={`${panelView === "room" ? "Hide" : "Show"} swap plan, ${planPercent}% done`}
              className={cn("gap-1.5 px-2 max-sm:border-transparent max-sm:bg-transparent max-sm:shadow-none", panelView === "room" && "border-(--primary-solid) bg-(--primary-soft)")}
              onClick={() => onTogglePanel("room")}
              size="sm"
              title={panelView === "room" ? "Hide swap plan" : "Show swap plan"}
              type="button"
              variant="outline"
            >
              <ProgressRing label="" percent={planPercent} size={20} />
              <span className="hidden sm:inline">Plan</span>
              <span className="hidden text-xs font-semibold text-(--text-muted) tabular-nums sm:inline">{planPercent}%</span>
              {sessionNeedsReply && <span aria-label="A session needs your reply" className="size-2 rounded-full bg-(--warning)" />}
            </Button>
          </>
        )}
        <HeaderMenu actions={menu} blocked={summary.state === "blocked_by_you"} muted={muted} />
      </div>
    </header>
  );
}
