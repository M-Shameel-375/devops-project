"use client";

import { CheckSquare, ChevronDown, Copy, Flag, Info, Pencil, Pin, PinOff, Reply, Star, StarOff, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { REACTIONS } from "@/shared/chat/chat";
import { cn } from "@/lib/utils";
import type { LocalMessage, MessageAction } from "./message-types";

const MENU_GAP = 6;

/** How long to hold a message on a phone before its menu opens. */
export const LONG_PRESS_MS = 450;

export function BubbleMenu({ message, canEdit, canReact, onAction, onReact, open, onOpenChange }: { message: LocalMessage; canEdit: boolean; canReact: boolean; onAction: (action: MessageAction, message: LocalMessage) => void; onReact: (message: LocalMessage, emoji: string | null) => void; open: boolean; onOpenChange: (open: boolean) => void }) {
  const setOpen = onOpenChange;
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => !rootRef.current?.contains(event.target as Node) && setOpen(false);
    const escape = (event: globalThis.KeyboardEvent) => event.key === "Escape" && setOpen(false);
    // The menu is placed on the screen, so it closes when the messages scroll under it.
    const scrolled = (event: Event) => !menuRef.current?.contains(event.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    window.addEventListener("keydown", escape);
    window.addEventListener("scroll", scrolled, true);
    window.addEventListener("resize", scrolled);
    return () => {
      document.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", escape);
      window.removeEventListener("scroll", scrolled, true);
      window.removeEventListener("resize", scrolled);
    };
  }, [open, setOpen]);

  // Opens upwards when the space below, inside the message list, is too small.
  // Otherwise the last messages' menus would hide under the message box.
  // It's fixed to the screen, so the scrolling list can't clip it.
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!open || !rootRef.current || !menu) return;
    const anchor = rootRef.current.getBoundingClientRect();
    const bounds = rootRef.current.closest('[role="log"]')?.getBoundingClientRect() ?? { top: 0, bottom: window.innerHeight };
    const { offsetWidth: width, offsetHeight: height } = menu;
    const fitsBelow = bounds.bottom - anchor.bottom >= height + MENU_GAP;
    const fitsAbove = anchor.top - bounds.top >= height + MENU_GAP;
    const above = !fitsBelow && (fitsAbove || anchor.top - bounds.top > bounds.bottom - anchor.bottom);
    const rawTop = fitsBelow ? anchor.bottom + MENU_GAP : fitsAbove ? anchor.top - height - MENU_GAP : above ? Math.max(bounds.top, anchor.top - height - MENU_GAP) : anchor.bottom + MENU_GAP;
    const top = Math.min(Math.max(rawTop, MENU_GAP), window.innerHeight - height - MENU_GAP);
    const rawLeft = message.mine ? anchor.right - width : anchor.left;
    const left = Math.min(Math.max(rawLeft, MENU_GAP), window.innerWidth - width - MENU_GAP);
    // Written straight to the element, before the browser paints, so it never shows in the wrong place.
    menu.style.top = `${top}px`;
    menu.style.left = `${left}px`;
    menu.style.transformOrigin = `${message.mine ? "right" : "left"} ${above ? "bottom" : "top"}`;
    menu.style.visibility = "visible";
  }, [open, message.mine]);

  const mineReaction = message.reactions?.find((item) => item.mine)?.emoji ?? null;
  const items: { action: MessageAction; label: string; icon: typeof Copy; danger?: boolean }[] = [
    { action: "reply", label: "Reply", icon: Reply },
    ...(message.type !== "image" || message.content ? [{ action: "copy" as const, label: "Copy", icon: Copy }] : []),
    ...(canEdit ? [{ action: "edit" as const, label: "Edit", icon: Pencil }] : []),
    ...(canReact ? [{ action: "pin" as const, label: message.pinnedAt ? "Unpin" : "Pin", icon: message.pinnedAt ? PinOff : Pin }] : []),
    { action: "star", label: message.starred ? "Unstar" : "Star", icon: message.starred ? StarOff : Star },
    ...(message.mine ? [{ action: "info" as const, label: "Info", icon: Info }] : []),
    { action: "select", label: "Select", icon: CheckSquare },
    ...(!message.mine ? [{ action: "report" as const, label: "Report", icon: Flag, danger: true }] : []),
    { action: "delete", label: "Delete", icon: Trash2, danger: true },
  ];

  return (
    <div className="relative" ref={rootRef}>
      <Button aria-expanded={open} aria-haspopup="menu" aria-label="Message options" className="max-md:hidden" onClick={() => setOpen(!open)} size="icon-xs" title="More (or right-click the message)" type="button" variant="ghost">
        <ChevronDown size={14} />
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div
            animate={{ opacity: 1, scale: 1 }}
            className={cn(
              "invisible fixed top-0 left-0 z-50 grid w-52 gap-0.5 rounded-xl border border-(--line) bg-(--surface) p-1 shadow-(--shadow-lg)",
            )}
            exit={{ opacity: 0, scale: 0.96 }}
            initial={{ opacity: 0, scale: 0.96 }}
            ref={menuRef}
            role="menu"
            transition={{ duration: 0.12 }}
          >
            {canReact && (
              <div className="mb-0.5 flex items-center justify-between border-b border-(--line) px-1 pt-0.5 pb-1.5">
                {REACTIONS.map((emoji) => (
                  <button
                    aria-label={`React with ${emoji}`}
                    aria-pressed={mineReaction === emoji}
                    className={cn("grid size-7 place-items-center rounded-full text-lg transition duration-150 hover:scale-115 hover:bg-(--surface-2)", mineReaction === emoji && "bg-(--primary-soft)")}
                    key={emoji}
                    onClick={() => {
                      setOpen(false);
                      onReact(message, mineReaction === emoji ? null : emoji);
                    }}
                    type="button"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
            {items.map(({ action, label, icon: Icon, danger }) => (
              <button
                className={cn("flex h-8 items-center gap-2.5 rounded-md px-2.5 text-left text-[13px] font-medium transition-colors duration-150", danger ? "text-(--danger) hover:bg-(--danger-soft)" : "hover:bg-(--surface-2)")}
                key={action}
                onClick={() => {
                  setOpen(false);
                  onAction(action, message);
                }}
                role="menuitem"
                type="button"
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The reactions under a message. Tapping one adds or takes back yours. */
export function Reactions({ message, canReact, onReact }: { message: LocalMessage; canReact: boolean; onReact: (message: LocalMessage, emoji: string | null) => void }) {
  const list = message.reactions ?? [];
  if (list.length === 0 || message.deleted) return null;

  return (
    <div className={cn("-mt-1 mb-0.5 flex flex-wrap gap-1 px-1", message.mine ? "justify-end" : "justify-start")}>
      {list.map((reaction) => (
        <button
          aria-label={`${reaction.emoji} ${reaction.count}${reaction.mine ? ", including you" : ""}`}
          className={cn(
            "inline-flex h-6 animate-in items-center gap-1 rounded-full border px-1.5 text-xs font-semibold shadow-(--shadow-sm) transition-colors duration-150 zoom-in-90",
            reaction.mine ? "border-(--primary-soft-line) bg-(--primary-soft) text-(--on-primary-soft)" : "border-(--line) bg-(--surface) text-(--text-muted)",
            canReact ? "hover:border-(--primary-solid)" : "cursor-default",
          )}
          disabled={!canReact}
          key={reaction.emoji}
          onClick={() => onReact(message, reaction.mine ? null : reaction.emoji)}
          type="button"
        >
          <span className="text-[13px] leading-none">{reaction.emoji}</span>
          {reaction.count > 1 && <span className="tabular-nums">{reaction.count}</span>}
        </button>
      ))}
    </div>
  );
}
