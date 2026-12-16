"use client";

import { CalendarClock, CheckCircle2, ChevronDown, ChevronUp, Copy, Pin, Search, Star, StarOff, Target, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { RoomGoal, RoomMeeting } from "@/modules/peer-to-peer/lib/swap-room";
import { formatWhen } from "@/modules/peer-to-peer/lib/swap-room";
import { messagePreview } from "@/shared/chat/chat";
import type { LocalMessage } from "@/shared/chat/chat-parts";

const BAR = "flex h-16 shrink-0 animate-in items-center gap-2 border-b border-(--line) bg-(--surface) px-3 duration-150 fade-in sm:px-4";

/** Shown instead of the header while you select messages. */
export function SelectionBar({ count, allStarred, canCopy, onCancel, onStar, onCopy, onDelete }: { count: number; allStarred: boolean; canCopy: boolean; onCancel: () => void; onStar: () => void; onCopy: () => void; onDelete: () => void }) {
  return (
    <div className={BAR}>
      <Button aria-label="Cancel selection" onClick={onCancel} size="icon-sm" type="button" variant="ghost">
        <X size={18} />
      </Button>
      <strong className="flex-1 text-sm font-semibold">{count} selected</strong>
      <Button onClick={onStar} size="sm" title={allStarred ? "Remove stars" : "Star"} type="button" variant="outline">
        {allStarred ? <StarOff size={15} /> : <Star size={15} />} <span className="hidden sm:inline">{allStarred ? "Unstar" : "Star"}</span>
      </Button>
      <Button disabled={!canCopy} onClick={onCopy} size="sm" type="button" variant="outline">
        <Copy size={15} /> <span className="hidden sm:inline">Copy</span>
      </Button>
      <Button onClick={onDelete} size="sm" type="button" variant="destructive">
        <Trash2 size={15} /> <span className="hidden sm:inline">Delete</span>
      </Button>
    </div>
  );
}

/** Search inside the chat, with previous and next match. */
export function SearchBar({ term, matchCount, matchIndex, searching, onTerm, onStep, onClose }: { term: string; matchCount: number; matchIndex: number; searching: boolean; onTerm: (value: string) => void; onStep: (direction: 1 | -1) => void; onClose: () => void }) {
  return (
    <div className={BAR}>
      <span className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
        <input
          aria-label="Search this chat"
          autoFocus
          className="h-9 w-full rounded-lg border border-(--line-strong) bg-(--surface) pr-3 pl-9 text-sm outline-none transition duration-150 focus:border-(--primary-solid) focus:ring-4 focus:ring-(--glow)"
          onChange={(event) => onTerm(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") onClose();
            if (event.key === "Enter" && matchCount) onStep(event.shiftKey ? -1 : 1);
          }}
          placeholder="Search messages"
          value={term}
        />
      </span>
      <span className="w-14 shrink-0 text-center text-xs text-(--text-muted) tabular-nums">{searching ? (matchCount ? `${matchIndex + 1} of ${matchCount}` : "None") : ""}</span>
      <Button aria-label="Previous match" disabled={!matchCount} onClick={() => onStep(-1)} size="icon-sm" type="button" variant="ghost"><ChevronUp size={17} /></Button>
      <Button aria-label="Next match" disabled={!matchCount} onClick={() => onStep(1)} size="icon-sm" type="button" variant="ghost"><ChevronDown size={17} /></Button>
      <Button aria-label="Close search" onClick={onClose} size="icon-sm" type="button" variant="ghost"><X size={17} /></Button>
    </div>
  );
}

/** The pinned message strip. Tapping it shows the message, then moves on to the next pin. */
export function PinnedBar({ pinned, index, canUnpin, onShow, onUnpin }: { pinned: LocalMessage[]; index: number; canUnpin: boolean; onShow: (message: LocalMessage) => void; onUnpin: (message: LocalMessage) => void }) {
  const shown = pinned[index % pinned.length];
  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-(--line) bg-(--surface) py-1.5 pr-2 pl-3 sm:pl-4">
      {pinned.length > 1 && (
        <span aria-hidden className="grid h-8 shrink-0 gap-0.5">
          {pinned.map((item) => <span className={cn("w-[3px] rounded-full", item.id === shown.id ? "bg-(--primary-solid)" : "bg-(--line-strong)")} key={item.id} />)}
        </span>
      )}
      <button className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md py-0.5 text-left" onClick={() => onShow(shown)} title={pinned.length > 1 ? "Show in chat, then the next pin" : "Show in chat"} type="button">
        <Pin className="shrink-0 text-(--primary-text)" size={14} />
        <span className="grid min-w-0">
          <small className="text-[11px] font-semibold text-(--primary-text)">Pinned{pinned.length > 1 ? ` · ${(index % pinned.length) + 1} of ${pinned.length}` : ""}</small>
          <span className="truncate text-[13px]">{messagePreview(shown) || "Photo"}</span>
        </span>
      </button>
      {canUnpin && (
        <Button aria-label="Unpin this message" onClick={() => onUnpin(shown)} size="icon-xs" title="Unpin" type="button" variant="ghost">
          <X size={14} />
        </Button>
      )}
    </div>
  );
}

/** The next unfinished goal on each side of the swap. */
export function FocusGoalsBar({ goals, partnerFirstName, canEdit, onDone }: { goals: RoomGoal[]; partnerFirstName: string; canEdit: boolean; onDone: (goalId: string) => void }) {
  const focus = (["me", "them"] as const).map((teacher) => ({ teacher, goal: goals.find((goal) => goal.teacher === teacher && !goal.done) ?? null }));
  if (!focus.some((item) => item.goal)) return null;

  return (
    <div className="hidden shrink-0 grid-cols-1 gap-px border-b border-(--line) bg-(--line) sm:grid sm:grid-cols-2">
      {focus.map(({ teacher, goal }, index) => (
        <div className={cn("min-w-0 items-center gap-2.5 bg-(--surface) px-4 py-2", index === 0 ? "flex" : "hidden sm:flex")} key={teacher}>
          <Target className="shrink-0 text-(--primary-text)" size={15} />
          <span className="grid min-w-0 flex-1">
            <small className="text-[11px] font-semibold text-(--text-subtle)">{teacher === "me" ? `You're teaching ${partnerFirstName}` : `${partnerFirstName} is teaching you`}</small>
            <span className="truncate text-[13px] font-semibold">{goal ? goal.title : "All goals done"}</span>
          </span>
          {goal && canEdit && (
            <Button onClick={() => onDone(goal.id)} size="xs" title="Mark this goal as done" type="button" variant="outline">
              <CheckCircle2 size={13} /> Done
            </Button>
          )}
        </div>
      ))}
    </div>
  );
}

/** A session waiting for your reply, or the next confirmed one. */
export function SessionNotice({ needsReply, next, partnerFirstName, onOpen }: { needsReply: RoomMeeting | null; next: RoomMeeting | null; partnerFirstName: string; onOpen: () => void }) {
  const meeting = needsReply ?? next;
  if (!meeting) return null;

  return (
    <button className="flex shrink-0 items-center gap-2 border-b border-(--line) bg-(--surface-2) px-3 py-2 text-left text-[13px] transition-colors duration-150 hover:bg-(--surface-3) max-sm:text-[13px] sm:px-4" onClick={onOpen} type="button">
      <CalendarClock className={cn("shrink-0", needsReply ? "text-(--warning)" : "text-(--primary-text)")} size={15} />
      <span className="min-w-0 flex-1 truncate">
        <strong className="font-semibold">{needsReply ? `${partnerFirstName} proposed a session:` : "Next session:"}</strong> {meeting.topic}, {formatWhen(meeting.startsAt)}
      </span>
      <span className="shrink-0 text-xs font-semibold text-(--primary-text)">{needsReply ? "Reply" : "View"}</span>
    </button>
  );
}
