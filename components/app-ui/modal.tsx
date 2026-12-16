"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, type ReactNode } from "react";

import { Button } from "@/components/ui/button";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** A wider dialog, for longer forms. */
  wide?: boolean;
}

export function Modal({ open, onClose, title, description, children, footer, wide = false }: ModalProps) {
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
        <div className="fixed inset-0 z-70 grid place-items-center p-4">
          <motion.button
            animate={{ opacity: 1 }}
            aria-label="Close"
            className="absolute inset-0 bg-(--overlay) backdrop-blur-[2px]"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            onClick={onClose}
            transition={{ duration: 0.18 }}
            type="button"
          />
          <motion.div
            animate={{ opacity: 1, y: 0, scale: 1 }}
            aria-modal="true"
            className={`relative grid max-h-[calc(100svh-2rem)] w-full ${wide ? "max-w-xl" : "max-w-md"} gap-4 overflow-y-auto rounded-2xl border border-(--line) bg-(--surface) p-5 shadow-(--shadow-lg) sm:p-6`}
            exit={{ opacity: 0, y: 6, scale: 0.985 }}
            initial={{ opacity: 0, y: 8, scale: 0.985 }}
            role="dialog"
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-heading text-lg font-semibold">{title}</h2>
                {description && <p className="mt-1 text-sm leading-relaxed wrap-anywhere text-(--text-muted)">{description}</p>}
              </div>
              <Button aria-label="Close" onClick={onClose} size="icon-sm" type="button" variant="ghost">
                <X size={16} />
              </Button>
            </header>
            {children}
            {footer && <footer className="flex flex-wrap justify-end gap-2">{footer}</footer>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
