"use client";

import { toast } from "sonner";

import { refreshData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import type { SwapAction } from "@/modules/peer-to-peer/lib/swaps";

/** How long the Undo button stays after ending a swap. The server allows a little longer. */
export const UNDO_TOAST_MS = 10_000;

/** What to say once an action worked. */
export function doneText(action: SwapAction, first: string, wasRunning: boolean) {
  const text: Record<SwapAction, string> = {
    accept: `You and ${first} are now swapping.`,
    reject: "Request declined.",
    ignore: "Request ignored.",
    cancel: wasRunning ? `Swap with ${first} ended.` : "Request withdrawn.",
    pause: "Swap paused. Upcoming sessions in it were cancelled.",
    resume: "Swap resumed.",
    "ask-resume": `We've asked ${first} to carry on.`,
    "undo-cancel": "Swap is back on.",
    restart: `We've asked ${first} to restart the swap.`,
    "accept-restart": "Swap restarted, with its plan and sessions.",
    "decline-restart": "Restart declined.",
  };
  return text[action];
}

export function sendSwapAction(swapId: string, action: SwapAction, reason?: string) {
  return appFetch(`/api/swaps/${swapId}`, { method: "PATCH", body: { action, reason } });
}

/** After ending a running swap: a short Undo, for when it was a mistake. */
export function offerUndo(swapId: string, first: string, onChanged?: () => void) {
  toast(`Swap with ${first} ended`, {
    id: `undo-${swapId}`,
    description: "Changed your mind? You can undo this for a few seconds.",
    duration: UNDO_TOAST_MS,
    action: {
      label: "Undo",
      onClick: () => {
        void sendSwapAction(swapId, "undo-cancel")
          .then(() => {
            toast.success("Swap is back on.");
            onChanged?.();
            void refreshData();
          })
          .catch((error: Error) => toast.error(error.message));
      },
    },
  });
}
