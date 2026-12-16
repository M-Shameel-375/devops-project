"use client";

import { ArrowLeftRight, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

import { ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { cn } from "@/lib/utils";
import type { SwapTrack } from "@/modules/peer-to-peer/lib/swaps";
import { type ChatMessage } from "@/shared/chat/chat";
import type { SwapRoomApi } from "../use-swap-room";
import { MediaTab } from "./media-tab";
import { PlanTab } from "./plan-tab";
import { type PanelTab, RoomInfo, first } from "./room-shared";
import { SavedTab } from "./saved-tab";
import { SessionsTab } from "./sessions-tab";

type Top = "Swaps" | "Media" | "Saved";
const TOP: Top[] = ["Swaps", "Media", "Saved"];
const SWAP_TABS = ["Goals", "Sessions"] as const;

const topOf = (tab: PanelTab): Top => (tab === "Media" || tab === "Saved" ? tab : "Swaps");

const STATE = {
  active: { label: "Active", className: "bg-(--success-soft) text-(--success)" },
  paused: { label: "Paused", className: "bg-(--warning-soft) text-(--warning)" },
  ended: { label: "Ended", className: "bg-(--surface-3) text-(--text-muted)" },
  pending: { label: "Waiting", className: "bg-(--primary-soft) text-(--on-primary-soft)" },
} as const;

function StateChip({ state }: { state: SwapTrack["state"] }) {
  return <span className={cn("shrink-0 rounded-md px-2 py-0.5 text-xs font-medium", STATE[state].className)}>{STATE[state].label}</span>;
}

/** The three parts of the panel. The chosen one is filled in ink-blue. */
function TopTabs({ value, onChange }: { value: Top; onChange: (top: Top) => void }) {
  return (
    <div aria-label="Swap details" className="grid grid-cols-3 gap-1 rounded-xl bg-(--surface-2) p-1" role="tablist">
      {TOP.map((item) => (
        <button
          aria-selected={value === item}
          className={cn(
            "h-9 rounded-lg text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-(--primary-solid)",
            value === item ? "bg-(--primary-solid) text-(--on-primary) shadow-(--shadow-sm)" : "text-(--text-muted) hover:text-(--text)",
          )}
          key={item}
          onClick={() => onChange(item)}
          role="tab"
          type="button"
        >
          {item}
        </button>
      ))}
    </div>
  );
}

/** One swap in the list: what each of you teaches, and where it stands. */
function SwapCard({ track, current, onOpen }: { track: SwapTrack; current: boolean; onOpen: () => void }) {
  return (
    <button
      className={cn(
        "card-interactive flex min-h-16 w-full items-center gap-3 rounded-xl border bg-(--surface) p-3.5 text-left shadow-(--shadow-sm) focus-visible:outline-2 focus-visible:outline-(--primary-solid)",
        current ? "border-(--primary-soft-line)" : "border-(--line)",
      )}
      onClick={onOpen}
      type="button"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)"><ArrowLeftRight size={17} /></span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="truncate text-sm"><span className="text-(--text-muted)">You teach </span><strong className="font-semibold">{track.youTeach}</strong></span>
        <span className="truncate text-sm"><span className="text-(--text-muted)">You learn </span><strong className="font-semibold">{track.youLearn}</strong></span>
      </span>
      <StateChip state={track.state} />
      <ChevronRight className="shrink-0 text-(--text-subtle)" size={18} />
    </button>
  );
}

/** Every swap with this person: running ones first, ended ones folded away. */
function SwapList({ tracks, current, onOpen }: { tracks: SwapTrack[]; current: string | null; onOpen: (id: string) => void }) {
  const [showEnded, setShowEnded] = useState(false);
  const running = tracks.filter((track) => track.state === "active" || track.state === "paused");
  const ended = tracks.filter((track) => track.state === "ended");

  return (
    <div className="grid gap-2.5">
      {running.map((track) => <SwapCard current={track.id === current} key={track.id} onOpen={() => onOpen(track.id)} track={track} />)}
      {ended.length > 0 && (
        <div className="grid gap-2.5">
          <button aria-expanded={showEnded} className="flex h-10 items-center gap-1.5 px-1 text-sm font-medium text-(--text-muted) transition-colors hover:text-(--text)" onClick={() => setShowEnded((value) => !value)} type="button">
            <ChevronDown className={cn("transition-transform duration-200", showEnded && "rotate-180")} size={16} /> Ended ({ended.length})
          </button>
          {showEnded && ended.map((track) => <SwapCard current={track.id === current} key={track.id} onOpen={() => onOpen(track.id)} track={track} />)}
        </div>
      )}
    </div>
  );
}

/** One swap: its title, then its goals or its sessions. */
function SwapDetail({ track, info, api, tab, onTab, onBack, onSchedule }: { track: SwapTrack | null; info: RoomInfo; api: SwapRoomApi; tab: "Goals" | "Sessions"; onTab: (tab: PanelTab) => void; onBack?: () => void; onSchedule: () => void }) {
  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-2">
        {onBack && (
          <button aria-label="All swaps" className="-ml-1 grid size-9 shrink-0 place-items-center rounded-lg text-(--text-muted) transition-colors hover:bg-(--surface-2) hover:text-(--text)" onClick={onBack} type="button">
            <ChevronLeft size={20} />
          </button>
        )}
        <span className="grid min-w-0 flex-1 text-sm leading-snug">
          <span className="truncate"><span className="text-(--text-muted)">You teach </span><strong className="font-semibold">{info.youTeach}</strong></span>
          <span className="truncate"><span className="text-(--text-muted)">You learn </span><strong className="font-semibold">{info.youLearn}</strong></span>
        </span>
        {track && <StateChip state={track.state} />}
      </div>

      <div className="flex border-b border-(--line)" role="tablist" aria-label={`Swap with ${first(info.partnerName)}`}>
        {SWAP_TABS.map((item) => (
          <button
            aria-selected={tab === item}
            className={cn(
              "-mb-px h-10 flex-1 border-b-2 text-sm font-medium transition-colors duration-200",
              tab === item ? "border-(--primary-solid) text-(--text)" : "border-transparent text-(--text-muted) hover:text-(--text)",
            )}
            key={item}
            onClick={() => onTab(item)}
            role="tab"
            type="button"
          >
            {item}
          </button>
        ))}
      </div>

      {!api.room && !api.error && <RowsSkeleton label="Loading the swap" rows={4} />}
      {api.room && tab === "Goals" && <PlanTab api={api} info={info} />}
      {api.room && tab === "Sessions" && <SessionsTab api={api} info={info} onSchedule={onSchedule} />}
    </div>
  );
}

export function RoomPanel({ id, info, api, tab, onTab, onSchedule, onShowInChat, mediaKey, pinned, savedKey, currentSwap, onPickSwap }: { id: string; info: RoomInfo; api: SwapRoomApi; tab: PanelTab; onTab: (tab: PanelTab) => void; onSchedule: () => void; onShowInChat: (messageId: string) => void; mediaKey: number; pinned: ChatMessage[]; savedKey: number; currentSwap: string | null; onPickSwap: (id: string) => void }) {
  const [browsing, setBrowsing] = useState(false);
  const inDrawer = id === "room-drawer";
  const top = topOf(tab);
  const tracks = (api.room?.tracks ?? []).filter((track) => track.state !== "pending");
  const track = tracks.find((item) => item.id === currentSwap) ?? null;
  // The list is only worth a step when there's more than one swap to choose from.
  const hasList = tracks.length > 1;

  function chooseTop(next: Top) {
    if (next === "Swaps") onTab(tab === "Sessions" ? "Sessions" : "Goals");
    else onTab(next);
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-(--page-cool)">
      <div className="shrink-0 border-b border-(--line) bg-(--surface) px-3 pt-3 pb-3">
        {/* On phones the panel is a full screen of its own, with a title like an app's. */}
        {inDrawer && <p className="mb-3 flex h-8 items-center pr-10 font-heading text-lg font-semibold">{first(info.partnerName)}</p>}
        <TopTabs onChange={chooseTop} value={top} />
      </div>
      <div className="min-h-0 flex-1 animate-in overflow-y-auto p-3 duration-200 fade-in sm:p-4" key={top}>
        {api.error && <ErrorNote message={api.error} />}
        {top === "Swaps" &&
          (hasList && browsing ? (
            <SwapList
              current={currentSwap}
              onOpen={(swapId) => {
                onPickSwap(swapId);
                setBrowsing(false);
              }}
              tracks={tracks}
            />
          ) : (
            <SwapDetail api={api} info={info} onBack={hasList ? () => setBrowsing(true) : undefined} onSchedule={onSchedule} onTab={onTab} tab={tab === "Sessions" ? "Sessions" : "Goals"} track={track} />
          ))}
        {top === "Media" && <MediaTab info={info} onShowInChat={onShowInChat} refreshKey={mediaKey} />}
        {top === "Saved" && <SavedTab info={info} onShowInChat={onShowInChat} pinned={pinned} refreshKey={savedKey} />}
      </div>
    </div>
  );
}
