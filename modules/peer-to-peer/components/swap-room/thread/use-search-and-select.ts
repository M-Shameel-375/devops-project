"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { MAX_SELECTED } from "@/shared/chat/chat";
import type { LocalMessage } from "@/shared/chat/chat-parts";

/** Search inside a chat: matches among the loaded messages, stepping through them. */
export function useChatSearch(messages: LocalMessage[] | null, onShow: (messageId: string) => void) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [index, setIndex] = useState(0);

  const needle = term.trim().toLowerCase();
  const searching = needle.length >= 2;
  const matches = searching ? (messages ?? []).filter((item) => !item.deleted && item.type !== "system" && item.content.toLowerCase().includes(needle)) : [];
  const current = matches.length ? Math.min(index, matches.length - 1) : 0;

  function step(direction: 1 | -1) {
    if (!matches.length) return;
    const next = (current + direction + matches.length) % matches.length;
    setIndex(next);
    onShow(matches[next].id);
  }

  function changeTerm(value: string) {
    setTerm(value);
    setIndex(0);
  }

  function close() {
    setOpen(false);
    changeTerm("");
  }

  return { open, setOpen, term, changeTerm, searching, matches, current, activeId: matches[current]?.id ?? null, step, close };
}

/** Selecting several messages to star, copy or delete them together. Escape ends it. */
export function useMessageSelection(messages: LocalMessage[] | null) {
  const [selected, setSelected] = useState<Set<string> | null>(null);

  useEffect(() => {
    if (!selected) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  function toggle(message: LocalMessage) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(message.id)) next.delete(message.id);
      else if (next.size < MAX_SELECTED) next.add(message.id);
      else toast.error(`You can select up to ${MAX_SELECTED} messages.`);
      return next.size ? next : null;
    });
  }

  const items = messages?.filter((item) => selected?.has(item.id)) ?? [];

  return { selected, items, start: (message: LocalMessage) => setSelected(new Set([message.id])), toggle, clear: () => setSelected(null) };
}
