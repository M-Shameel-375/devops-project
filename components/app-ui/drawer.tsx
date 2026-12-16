"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** A panel that slides in from the right. */
export function Drawer({ open, onClose, label, children, className }: { open: boolean; onClose: () => void; label: string; children: ReactNode; className?: string }) {
  useEffect(() => {
    if (!open) return;

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-70">
          <motion.button
            animate={{ opacity: 1 }}
            aria-label="Close"
            className="absolute inset-0 bg-(--overlay) backdrop-blur-[2px]"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            onClick={onClose}
            transition={{ duration: 0.2 }}
            type="button"
          />
          <motion.aside
            animate={{ x: 0 }}
            aria-label={label}
            aria-modal="true"
            className={cn("absolute inset-y-0 right-0 flex w-full max-w-md flex-col overflow-y-auto rounded-l-2xl border-l border-(--line) bg-(--surface) shadow-(--shadow-lg)", className)}
            exit={{ x: "100%" }}
            initial={{ x: "100%" }}
            role="dialog"
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <Button aria-label="Close" className="absolute top-4 right-4 z-10" onClick={onClose} size="icon-sm" type="button" variant="ghost">
              <X size={16} />
            </Button>
            {children}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
