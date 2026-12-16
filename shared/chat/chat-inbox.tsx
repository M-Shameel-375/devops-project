"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { appFetch } from "@/lib/app-api";
import { lastMessageOf, messagePreview, toChatMessage, type ConversationSummary, type MessageRow } from "@/shared/chat/chat";
import { createClient } from "@/lib/supabase/client";
import { useAppUser } from "@/shared/auth/app-user-context";
import { isMutedChat } from "@/shared/chat/chat-prefs";

const RELOAD_DELAY_MS = 300;
const DELIVERED_DELAY_MS = 250;

interface ChatInbox {
  conversations: ConversationSummary[] | null;
  error: string;
  unreadTotal: number;
  reload: () => void;
  markRead: (conversationId: string) => void;
  /** The chat on screen right now. Its new messages don't count as unread or show a toast. */
  setOpenConversation: (conversationId: string | null) => void;
}

const InboxContext = createContext<ChatInbox | null>(null);

export function useChatInbox() {
  const value = useContext(InboxContext);
  if (!value) throw new Error("useChatInbox must be used inside ChatInboxProvider.");
  return value;
}

/**
 * One live connection for every chat, shared by the whole app.
 * It keeps the conversation list and unread counts current, marks messages delivered while
 * the app is open, and shows a toast for new messages unless you're already in Messages.
 */
export function ChatInboxProvider({ children }: { children: ReactNode }) {
  const user = useAppUser();
  const router = useRouter();
  const pathname = usePathname();
  const [conversations, setConversations] = useState<ConversationSummary[] | null>(null);
  const [error, setError] = useState("");
  const listRef = useRef<ConversationSummary[] | null>(null);
  const openRef = useRef<string | null>(null);
  const pathRef = useRef(pathname);
  const reloadTimer = useRef<number | undefined>(undefined);
  const deliveredTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  const update = useCallback((next: (current: ConversationSummary[] | null) => ConversationSummary[] | null) => {
    setConversations((current) => {
      const value = next(current);
      listRef.current = value;
      return value;
    });
  }, []);

  const load = useCallback(async () => {
    try {
      const list = await appFetch<ConversationSummary[]>("/api/chat");
      // The open chat is already read on screen.
      update(() => list.map((item) => (item.id === openRef.current ? { ...item, unread: 0 } : item)));
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load your messages.");
    }
  }, [update]);

  const reload = useCallback(() => {
    window.clearTimeout(reloadTimer.current);
    reloadTimer.current = window.setTimeout(() => void load(), RELOAD_DELAY_MS);
  }, [load]);

  const markDelivered = useCallback(() => {
    window.clearTimeout(deliveredTimer.current);
    deliveredTimer.current = window.setTimeout(() => void fetch("/api/chat/delivered", { method: "POST" }).catch(() => undefined), DELIVERED_DELAY_MS);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    markDelivered();
    return () => window.clearTimeout(timer);
  }, [load, markDelivered]);

  // Signing in to another account in a different tab changes this tab's session too.
  // When you come back to this tab, reload it so it never acts as the wrong person.
  useEffect(() => {
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      const { data } = await createClient().auth.getSession();
      if (data.session && data.session.user.id !== user.id) window.location.reload();
    };
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [user.id]);

  useEffect(() => {
    const supabase = createClient();

    function receive(row: MessageRow) {
      const message = toChatMessage(row, user.id);
      const known = listRef.current?.find((item) => item.id === row.conversation_id);
      if (!known) return reload();

      const viewing = openRef.current === row.conversation_id && document.visibilityState === "visible";
      if (!message.mine) markDelivered();

      update((current) => {
        if (!current) return current;
        const item = current.find((entry) => entry.id === row.conversation_id);
        if (!item) return current;

        const moved: ConversationSummary = {
          ...item,
          unread: message.mine || viewing || message.type === "system" ? item.unread : item.unread + 1,
          lastMessage: lastMessageOf(message),
        };
        return [moved, ...current.filter((entry) => entry.id !== item.id)];
      });

      // Like most chat apps: no pop-up while you're in Messages, or for a chat you muted.
      if (!message.mine && message.type !== "system" && !pathRef.current?.startsWith("/messages") && !isMutedChat(row.conversation_id)) {
        toast(message.ai ? `Skill-Verse AI, in your chat with ${known.person.name.split(" ")[0]}` : known.person.name, {
          id: `chat-${row.conversation_id}`,
          description: messagePreview(message).slice(0, 120),
          action: { label: "Reply", onClick: () => router.push(`/messages?room=${row.conversation_id}`) },
        });
      }
    }

    const channel = supabase
      .channel(`inbox:${user.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, (payload) => receive(payload.new as MessageRow))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_conversations" }, reload)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chat_conversations" }, (payload) => {
        // Every new message touches last_message_at. Only lock changes need a reload.
        const row = payload.new as { locked_at: string | null; id: string };
        const known = listRef.current?.find((item) => item.id === row.id);
        if (!known || (known.state === "locked") !== Boolean(row.locked_at)) reload();
      })
      .subscribe();

    return () => {
      window.clearTimeout(reloadTimer.current);
      window.clearTimeout(deliveredTimer.current);
      void supabase.removeChannel(channel);
    };
  }, [user.id, reload, update, markDelivered, router]);

  const markRead = useCallback(
    (conversationId: string) => update((current) => current?.map((item) => (item.id === conversationId && item.unread ? { ...item, unread: 0 } : item)) ?? current),
    [update],
  );

  const setOpenConversation = useCallback((conversationId: string | null) => {
    openRef.current = conversationId;
  }, []);

  const value = useMemo<ChatInbox>(
    () => ({
      conversations,
      error,
      unreadTotal: (conversations ?? []).reduce((sum, item) => sum + item.unread, 0),
      reload,
      markRead,
      setOpenConversation,
    }),
    [conversations, error, reload, markRead, setOpenConversation],
  );

  return <InboxContext.Provider value={value}>{children}</InboxContext.Provider>;
}
