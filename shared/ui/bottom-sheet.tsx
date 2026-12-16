"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const subscribeNever = () => () => undefined;

/**
 * A panel that slides up from the bottom of the screen, like in a phone app.
 * It's drawn at the end of the page, so a parent with blur or transforms can't trap it.
 */
export function BottomSheet({ open, title, onClose, footer, children }: { open: boolean; title: string; onClose: () => void; footer?: ReactNode; children: ReactNode }) {
  // True only in the browser, where there is a page to draw into.
  const mounted = useSyncExternalStore(subscribeNever, () => true, () => false);

  // The page behind doesn't scroll while the sheet is open.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const close = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", close);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", close);
    };
  }, [open, onClose]);

  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-90">
          <motion.button animate={{ opacity: 1 }} aria-label="Close" className="absolute inset-0 bg-(--overlay)" exit={{ opacity: 0 }} initial={{ opacity: 0 }} onClick={onClose} type="button" />
          <motion.div
            animate={{ y: 0 }}
            aria-label={title}
            aria-modal="true"
            className="absolute inset-x-0 bottom-0 flex max-h-[85svh] flex-col rounded-t-3xl bg-(--surface) shadow-(--shadow-lg)"
            exit={{ y: "100%" }}
            initial={{ y: "100%" }}
            role="dialog"
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-(--line-strong)" />
            <header className="flex shrink-0 items-center justify-between px-4 pt-2 pb-2">
              <h2 className="font-heading text-lg font-semibold">{title}</h2>
              <Button aria-label="Close" onClick={onClose} size="icon-sm" type="button" variant="ghost"><X size={18} /></Button>
            </header>
            <div className="grid min-h-0 gap-5 overflow-y-auto overscroll-contain px-4 pt-1 pb-4">{children}</div>
            {footer && <footer className="grid shrink-0 grid-cols-2 gap-2 border-t border-(--line) p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">{footer}</footer>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/** One group of tappable choices inside a sheet. */
export function ChoiceRow({ title, options, value, onPick }: { title: string; options: readonly { value: string; label: string }[]; value: string; onPick: (value: string) => void }) {
  return (
    <section className="grid gap-2">
      <h3 className="text-[13px] font-semibold text-(--text-muted)">{title}</h3>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            aria-pressed={value === option.value}
            className={cn("h-9 rounded-full border px-3.5 text-[13px] font-semibold transition-colors duration-150", value === option.value ? "border-(--primary-solid) bg-(--primary-solid) text-(--on-primary)" : "border-(--line) bg-(--surface) text-(--text) active:bg-(--surface-2)")}
            key={option.value || "any"}
            onClick={() => onPick(option.value)}
            type="button"
          >
            {option.label}
          </button>
        ))}
      </div>
    </section>
  );
}

/** A small rounded button for phone filter rows. */
export function PillButton({ active, onClick, children, label }: { active?: boolean; onClick: () => void; children: ReactNode; label?: string }) {
  return (
    <button
      aria-label={label}
      aria-pressed={active}
      className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold shadow-(--shadow-sm) transition-colors duration-150", active ? "border-(--primary-solid) bg-(--primary-solid) text-(--on-primary)" : "border-(--line) bg-(--surface) text-(--text) active:bg-(--surface-2)")}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}
