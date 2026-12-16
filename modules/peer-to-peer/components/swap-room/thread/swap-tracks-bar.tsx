"use client";

import { ArrowLeftRight, Check, Pause, Play, RotateCcw, Undo2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SwapAction, SwapTrack } from "@/modules/peer-to-peer/lib/swaps";

const pair = (track: SwapTrack) => `${track.youTeach} ⇄ ${track.youLearn}`;

interface Notice {
  id: string;
  tone: "info" | "warning";
  icon: typeof Pause;
  text: string;
  actions: { label: string; action: SwapAction; primary?: boolean; icon?: typeof Pause }[];
}

/**
 * What needs a tap right now, for each skill swap with this person. Each button only goes to
 * the person allowed to use it: the one who paused resumes; the other can ask them to.
 * The one who ended a swap gets Undo for a few seconds; the other person can ask to restart it.
 */
function noticesFor(tracks: SwapTrack[], first: string): Notice[] {
  return tracks.flatMap((track): Notice[] => {
    const name = pair(track);
    if (track.state === "pending" && !track.byYou) {
      return [{ id: track.id, tone: "info", icon: ArrowLeftRight, text: `${first} wants to add another swap: you teach ${track.youTeach}, they teach ${track.youLearn}.`, actions: [{ label: "Accept", action: "accept", primary: true, icon: Check }, { label: "Decline", action: "reject", icon: X }] }];
    }
    if (track.state === "pending") return [{ id: track.id, tone: "info", icon: ArrowLeftRight, text: `Waiting for ${first} to accept ${name}.`, actions: [{ label: "Withdraw", action: "cancel" }] }];

    if (track.state === "paused" && track.byYou) {
      return [{
        id: track.id,
        tone: "warning",
        icon: Pause,
        text: track.resumeAsked ? `${first} would like to carry on with ${name}.` : `You paused ${name}. You can still chat; sessions are on hold until you resume.`,
        actions: [{ label: "Resume", action: "resume", primary: true, icon: Play }],
      }];
    }
    if (track.state === "paused") {
      return [{
        id: track.id,
        tone: "warning",
        icon: Pause,
        text: track.resumeAsked ? `You asked ${first} to resume ${name}. Only they can resume it.` : `${first} paused ${name}. You can still chat; sessions are on hold.`,
        actions: track.resumeAsked ? [] : [{ label: "Ask to resume", action: "ask-resume", primary: true, icon: Play }],
      }];
    }

    if (track.state !== "ended") return [];
    if (track.canUndo) return [{ id: track.id, tone: "warning", icon: Undo2, text: `You ended ${name}. Undo if that was a mistake.`, actions: [{ label: "Undo", action: "undo-cancel", primary: true, icon: Undo2 }] }];
    if (track.restart === "asked-by-them") {
      return [{ id: track.id, tone: "info", icon: RotateCcw, text: `${first} wants to restart ${name}, with its plan and past sessions.`, actions: [{ label: "Restart", action: "accept-restart", primary: true, icon: RotateCcw }, { label: "No thanks", action: "decline-restart" }] }];
    }
    if (track.restart === "asked-by-you") return [{ id: track.id, tone: "info", icon: RotateCcw, text: `You asked ${first} to restart ${name}.`, actions: [] }];
    // The person who ended it can change their mind from Swap requests → History instead.
    if (track.restart === "can-ask" && !track.endedByYou) {
      return [{ id: track.id, tone: "info", icon: RotateCcw, text: `${first} ended ${name}. You can ask to bring it back within 7 days.`, actions: [{ label: "Ask to restart", action: "restart", primary: true, icon: RotateCcw }] }];
    }
    return [];
  });
}

/** A slim bar per swap that needs attention: a new request, a pause, or a swap that can come back. */
export function SwapTracksBar({ tracks, partnerFirstName, busy, onAction }: { tracks: SwapTrack[]; partnerFirstName: string; busy: string | null; onAction: (track: SwapTrack, action: SwapAction) => void }) {
  const notices = noticesFor(tracks, partnerFirstName);
  return (
    <AnimatePresence initial={false}>
      {notices.map((notice) => {
        const track = tracks.find((item) => item.id === notice.id)!;
        const Icon = notice.icon;
        return (
          <motion.div animate={{ height: "auto", opacity: 1 }} className="shrink-0 overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={{ height: 0, opacity: 0 }} key={`${notice.id}-${notice.text}`} transition={{ duration: 0.2 }}>
            <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-3 py-2 sm:px-4", notice.tone === "warning" ? "border-(--warning)/25 bg-(--warning-soft)" : "border-(--primary-soft-line) bg-(--primary-soft)")}>
              <Icon className={cn("shrink-0", notice.tone === "warning" ? "text-(--warning)" : "text-(--primary-text)")} size={15} />
              <p className="min-w-0 flex-1 text-[13px] font-medium">{notice.text}</p>
              {notice.actions.length > 0 && (
                <span className="flex shrink-0 gap-1.5">
                  {notice.actions.map(({ label, action, primary, icon: ActionIcon }) => (
                    <Button className="h-8 px-3 text-[13px]" disabled={busy === track.id} key={action} onClick={() => onAction(track, action)} size="sm" type="button" variant={primary ? "default" : "outline"}>
                      {ActionIcon && <ActionIcon size={13} />} {label}
                    </Button>
                  ))}
                </span>
              )}
            </div>
          </motion.div>
        );
      })}
    </AnimatePresence>
  );
}
