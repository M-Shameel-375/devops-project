"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * A panel that slides up from the bottom, the way phone apps show options.
 * Drag the handle down, tap outside or press Escape to close it.
 */
export function BottomSheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", handleKey);
    // The page behind stays still while the sheet is open.
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = overflow;
    };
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
          <motion.section
            animate={{ y: 0 }}
            aria-label={title}
            aria-modal="true"
            className="absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-3xl border-t border-(--line) bg-(--surface) shadow-(--shadow-lg)"
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            exit={{ y: "100%" }}
            initial={{ y: "100%" }}
            onDragEnd={(_, info) => (info.offset.y > 90 || info.velocity.y > 500) && onClose()}
            role="dialog"
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="grid shrink-0 justify-items-center pt-2.5 pb-1">
              <span aria-hidden className="h-1.5 w-10 rounded-full bg-(--line-strong)" />
            </div>
            <h2 className="shrink-0 px-5 pt-1 pb-3 font-heading text-lg font-semibold">{title}</h2>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">{children}</div>
            {footer && <div className="shrink-0 border-t border-(--line) px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">{footer}</div>}
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
}

/** Tap-to-pick options for the phone filter sheet. Tapping the chosen one again clears it. */
export function ChipGroup({ label, value, options, onChange }: { label: string; value: string; options: readonly { value: string; label: string }[]; onChange: (value: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = value === option.value;
          return (
            <button
              aria-pressed={active}
              className={cn(
                "h-9 rounded-full border px-3.5 text-sm font-semibold transition-colors duration-150",
                active ? "border-transparent bg-(--primary-solid) text-(--on-primary)" : "border-(--line-strong) bg-(--surface) text-(--text)",
              )}
              key={option.value}
              onClick={() => onChange(active ? "" : option.value)}
              type="button"
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
