"use client";

import { PhoneCall, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import { clearActiveCall, readActiveCall, type ActiveCall } from "@/shared/video-call/active-call";

/**
 * A green bar at the top when you left the call screen without hanging up, like Google Meet's.
 * Tapping it goes straight back into the call; the cross forgets it.
 */
export function ReturnToCall({ pathname }: { pathname: string }) {
  const [call, setCall] = useState<ActiveCall | null>(null);

  // Read after the page changes; the call screen saves it while you're in a call.
  useEffect(() => {
    const timer = window.setTimeout(() => setCall(readActiveCall()), 0);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return (
    <AnimatePresence>
      {call && (
        <motion.div
          animate={{ y: 0, opacity: 1 }}
          className="fixed inset-x-0 top-0 z-60 flex justify-center px-3 pt-[calc(0.5rem+env(safe-area-inset-top))]"
          exit={{ y: -16, opacity: 0 }}
          initial={{ y: -16, opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="flex w-full max-w-md items-center gap-1 rounded-full bg-(--success) p-1 pl-1 text-(--on-status) shadow-(--shadow-lg)">
            <Link className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full px-2 py-1.5 text-sm font-semibold" href={`/call/${encodeURIComponent(call.callId)}?resume=1`}>
              <span className="relative grid size-7 shrink-0 place-items-center rounded-full bg-(--on-status)/20">
                <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-(--on-status)/25" />
                <PhoneCall size={14} />
              </span>
              <span className="min-w-0 truncate">Call with {call.partner.split(" ")[0]} · Tap to return</span>
            </Link>
            <button
              aria-label="Forget this call"
              className={cn("grid size-8 shrink-0 place-items-center rounded-full transition-colors duration-150 hover:bg-(--on-status)/15")}
              onClick={() => {
                clearActiveCall();
                setCall(null);
              }}
              type="button"
            >
              <X size={15} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
