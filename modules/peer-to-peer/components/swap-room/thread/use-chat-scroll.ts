"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { appFetch } from "@/lib/app-api";
import type { ConversationDetail } from "@/shared/chat/chat";
import { HIGHLIGHT_MS, JUMP_MAX_PAGES, mergeMessages } from "./thread-utils";
import type { ChatLive } from "./use-chat-live";

const AWAY_FROM_LATEST_PX = 200;
/** How close to the top, in pixels, before older messages start loading. */
const LOAD_OLDER_AT_PX = 160;

/**
 * Scrolling in a chat: opens at the newest message, loads older ones near the top
 * (keeping your place, like messaging apps), and jumps to a message on request.
 */
export function useChatScroll(conversationId: string, live: ChatLive, onBeforeJump?: () => void) {
  const { messages, setMessages, hasMore, setHasMore, typing, awayRef, setAway } = live;
  const scrollerRef = useRef<HTMLDivElement>(null);
  const keepOffset = useRef<number | null>(null);
  const highlightTimer = useRef<number | undefined>(undefined);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [highlight, setHighlight] = useState<string | null>(null);

  // New messages only pull you down when you're already at the bottom, or when you sent them.
  // Otherwise a button shows how many arrived.
  const count = messages?.length ?? 0;
  const lastMine = messages?.at(-1)?.mine;
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    if (keepOffset.current !== null) {
      scroller.scrollTop = scroller.scrollHeight - keepOffset.current;
      keepOffset.current = null;
      return;
    }

    if (!awayRef.current || lastMine) scroller.scrollTo({ top: scroller.scrollHeight, behavior: scroller.scrollTop > 0 ? "smooth" : "auto" });
    // Runs when the number of messages changes, not when scrolling does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, typing]);

  async function loadOlder() {
    const oldest = messages?.find((message) => !message.pending);
    if (!oldest || loadingOlder) return;

    setLoadingOlder(true);
    try {
      const detail = await appFetch<Pick<ConversationDetail, "messages" | "hasMore">>(`/api/chat/${conversationId}?before=${encodeURIComponent(oldest.createdAt)}`);
      const scroller = scrollerRef.current;
      if (scroller) keepOffset.current = scroller.scrollHeight - scroller.scrollTop;
      setMessages((current) => mergeMessages(current ?? [], detail.messages));
      setHasMore(detail.hasMore);
    } catch (loadError) {
      toast.error(loadError instanceof Error ? loadError.message : "Unable to load older messages.");
    } finally {
      setLoadingOlder(false);
    }
  }

  // A short first page can leave no room to scroll, so nothing would trigger the next one.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || !hasMore || loadingOlder || !messages?.length) return;
    if (scroller.scrollHeight <= scroller.clientHeight + LOAD_OLDER_AT_PX) void loadOlder();
    // Checks after each page arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, hasMore]);

  useEffect(() => () => window.clearTimeout(highlightTimer.current), []);

  function handleScroll() {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    if (scroller.scrollTop < LOAD_OLDER_AT_PX && hasMore && !loadingOlder) void loadOlder();
    setAway(scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight > AWAY_FROM_LATEST_PX);
  }

  function jumpToLatest() {
    scrollerRef.current?.scrollTo({ top: scrollerRef.current.scrollHeight, behavior: "smooth" });
  }

  /** Scrolls to a message and flashes it, loading older messages first when needed. */
  async function jumpTo(messageId: string) {
    let list = messages ?? [];
    let more = hasMore;
    for (let page = 0; !list.some((item) => item.id === messageId) && more && page < JUMP_MAX_PAGES; page++) {
      const oldest = list.find((item) => !item.pending);
      if (!oldest) break;
      try {
        const detail = await appFetch<ConversationDetail>(`/api/chat/${conversationId}?before=${encodeURIComponent(oldest.createdAt)}`);
        list = mergeMessages(list, detail.messages);
        more = detail.hasMore;
      } catch {
        break;
      }
    }
    if (!list.some((item) => item.id === messageId)) return void toast.error("That message isn't available any more.");
    if (list !== messages) {
      setMessages(list);
      setHasMore(more);
    }
    onBeforeJump?.();
    window.requestAnimationFrame(() => {
      document.getElementById(`msg-${messageId}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
      setHighlight(messageId);
      window.clearTimeout(highlightTimer.current);
      highlightTimer.current = window.setTimeout(() => setHighlight(null), HIGHLIGHT_MS);
    });
  }

  return { scrollerRef, loadingOlder, loadOlder, handleScroll, jumpToLatest, jumpTo, highlight };
}
