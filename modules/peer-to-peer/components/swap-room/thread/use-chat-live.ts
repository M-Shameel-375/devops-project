"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { appFetch } from "@/lib/app-api";
import { createClient } from "@/lib/supabase/client";
import { toChatMessage, type ConversationDetail, type MessageRow } from "@/shared/chat/chat";
import type { LocalMessage } from "@/shared/chat/chat-parts";
import { applyReaction, mergeMessages, threadCache, updateMessages, withPin } from "./thread-utils";

const TYPING_SEND_EVERY_MS = 2500;
const TYPING_SHOWN_FOR_MS = 4000;
const READ_DELAY_MS = 150;
const PARTNER_AI_TIMEOUT_MS = 45_000;

interface LiveOptions {
  conversationId: string;
  userId: string;
  onRead: (conversationId: string) => void;
  onChanged: () => void;
}

/**
 * One chat's messages, kept live for both people.
 * Messages travel two ways: straight from the sender's screen (fast), and from the
 * database (certain). Both carry the same id, so a message never shows twice.
 */
export function useChatLive({ conversationId: id, userId, onRead, onChanged }: LiveOptions) {
  const cached = threadCache.get(id);
  const [messages, setMessages] = useState<LocalMessage[] | null>(cached?.messages ?? null);
  const [hasMore, setHasMore] = useState(cached?.hasMore ?? false);
  const [pinned, setPinned] = useState<LocalMessage[]>(cached?.pinned ?? []);
  const [error, setError] = useState("");
  const [typing, setTyping] = useState(false);
  const [partnerAiThinking, setPartnerAiThinking] = useState(false);
  /** Goes up when photos or links change, so the Media tab reloads. */
  const [mediaKey, setMediaKey] = useState(0);
  // Whether you've scrolled up, away from the newest message, and how many arrived since.
  const [away, setAwayState] = useState(false);
  const [unseen, setUnseen] = useState(0);

  const awayRef = useRef(false);
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null);
  const hiddenIds = useRef(new Set<string>());
  const lastTypingSent = useRef(0);
  const typingTimer = useRef<number | undefined>(undefined);
  const readTimer = useRef<number | undefined>(undefined);
  const aiTimer = useRef<number | undefined>(undefined);

  // Keep this chat in memory, so opening it again is instant.
  useEffect(() => {
    if (messages) threadCache.set(id, { messages: messages.filter((item) => !item.pending && !item.failed), hasMore, pinned });
  }, [id, messages, hasMore, pinned]);

  const broadcast = useCallback((event: string, payload: object) => {
    void channelRef.current?.send({ type: "broadcast", event, payload });
  }, []);

  /** Records that you've read their messages, and tells their screen straight away. */
  const markRead = useCallback(() => {
    if (document.visibilityState !== "visible") return;
    window.clearTimeout(readTimer.current);
    readTimer.current = window.setTimeout(() => {
      broadcast("read", { userId, at: new Date().toISOString() });
      void fetch(`/api/chat/${id}/receipts`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ read: true }) }).catch(() => undefined);
      onRead(id);
    }, READ_DELAY_MS);
  }, [broadcast, id, onRead, userId]);

  const setAway = useCallback(
    (isAway: boolean) => {
      if (isAway === awayRef.current) return;
      awayRef.current = isAway;
      setAwayState(isAway);
      if (!isAway) {
        setUnseen(0);
        markRead();
      }
    },
    [markRead],
  );

  // First page of messages.
  useEffect(() => {
    let cancelled = false;
    appFetch<ConversationDetail>(`/api/chat/${id}`)
      .then((detail) => {
        if (cancelled) return;
        // Messages the server no longer returns (deleted for you elsewhere) drop out of the cached copy.
        const fresh = new Set(detail.messages.map((item) => item.id));
        const oldest = detail.messages[0]?.createdAt ?? "";
        setMessages((current) => mergeMessages((current ?? []).filter((item) => item.pending || item.failed || fresh.has(item.id) || item.createdAt < oldest), detail.messages));
        setHasMore(detail.hasMore);
        setPinned(detail.pinned ?? []);
        markRead();
      })
      .catch((loadError: Error) => !cancelled && setError(loadError.message));
    return () => {
      cancelled = true;
    };
  }, [id, markRead]);

  // The live connection: new and changed messages, read receipts, reactions, typing and AI status.
  useEffect(() => {
    const supabase = createClient();
    const filter = `conversation_id=eq.${id}`;

    const receive = (row: MessageRow) => {
      if (hiddenIds.current.has(row.id)) return;
      const message = toChatMessage(row, userId);
      let added = false;
      setPinned((current) => (message.pinnedAt || current.some((item) => item.id === message.id) ? withPin(current, message) : current));
      setMessages((current) => {
        if (!current) return current;
        added = !current.some((item) => item.id === message.id);
        return mergeMessages(current, [message]);
      });

      if (message.ai) setPartnerAiThinking(false);
      if (!message.mine && !message.readAt) {
        setTyping(false);
        if (!awayRef.current) markRead();
        else if (added) setUnseen((count) => count + 1);
      }
      if (message.type === "image" || message.type === "code" || /https?:\/\//i.test(message.content)) setMediaKey((key) => key + 1);
    };

    const fromPartner = (payload: unknown) => (payload as { userId?: string }).userId !== userId;

    const channel = supabase
      .channel(`chat:${id}`, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "message" }, ({ payload }) => receive(payload as MessageRow))
      .on("broadcast", { event: "read" }, ({ payload }) => {
        if (!fromPartner(payload)) return;
        const { at } = payload as { at: string };
        // They've just read everything you had sent.
        setMessages((current) => current?.map((item) => (item.mine && !item.readAt && !item.pending && !item.failed ? { ...item, deliveredAt: item.deliveredAt ?? at, readAt: at } : item)) ?? current);
      })
      .on("broadcast", { event: "reaction" }, ({ payload }) => {
        if (!fromPartner(payload)) return;
        const { messageId, emoji } = payload as { messageId: string; emoji: string | null };
        setMessages((current) => updateMessages(current, [messageId], (item) => ({ ...item, reactions: applyReaction(item.reactions ?? [], emoji, false) })));
      })
      .on("broadcast", { event: "ai" }, ({ payload }) => {
        if (!fromPartner(payload)) return;
        const { thinking } = payload as { thinking: boolean };
        setPartnerAiThinking(thinking);
        window.clearTimeout(aiTimer.current);
        if (thinking) aiTimer.current = window.setTimeout(() => setPartnerAiThinking(false), PARTNER_AI_TIMEOUT_MS);
      })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (!fromPartner(payload)) return;
        setTyping(true);
        window.clearTimeout(typingTimer.current);
        typingTimer.current = window.setTimeout(() => setTyping(false), TYPING_SHOWN_FOR_MS);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter }, (payload) => receive(payload.new as MessageRow))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chat_messages", filter }, (payload) => receive(payload.new as MessageRow))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chat_conversations", filter: `id=eq.${id}` }, (payload) => {
        if ((payload.new as { locked_at: string | null }).locked_at !== (payload.old as { locked_at?: string | null }).locked_at) onChanged();
      })
      .subscribe();

    channelRef.current = channel;
    const onVisible = () => !awayRef.current && markRead();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearTimeout(typingTimer.current);
      window.clearTimeout(readTimer.current);
      window.clearTimeout(aiTimer.current);
      document.removeEventListener("visibilitychange", onVisible);
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [id, userId, markRead, onChanged]);

  /** Tells their screen you're typing, at most every few seconds. */
  const sendTyping = useCallback(() => {
    const now = Date.now();
    if (now - lastTypingSent.current < TYPING_SEND_EVERY_MS) return;
    lastTypingSent.current = now;
    broadcast("typing", { userId });
  }, [broadcast, userId]);

  return {
    messages,
    setMessages,
    hasMore,
    setHasMore,
    pinned,
    setPinned,
    error,
    typing,
    partnerAiThinking,
    setPartnerAiThinking,
    mediaKey,
    bumpMedia: () => setMediaKey((key) => key + 1),
    away,
    setAway,
    unseen,
    awayRef,
    hiddenIds,
    broadcast,
    markRead,
    sendTyping,
    resetTyping: () => (lastTypingSent.current = 0),
  };
}

export type ChatLive = ReturnType<typeof useChatLive>;
