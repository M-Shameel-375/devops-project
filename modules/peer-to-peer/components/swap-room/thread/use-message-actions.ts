"use client";

import { useCallback, useRef } from "react";
import { toast } from "sonner";

import { errorMessage } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { createClient } from "@/lib/supabase/client";
import { toChatMessage, type ChatMessage, type MessageRow } from "@/shared/chat/chat";
import type { Draft, LocalMessage } from "@/shared/chat/chat-parts";
import { uploadToStorage } from "@/shared/uploads/storage-upload";
import { applyReaction, draftMessage, mergeMessages, shrinkPhoto, toRow, updateMessages, withPin } from "./thread-utils";
import type { ChatLive } from "./use-chat-live";

interface ActionOptions {
  conversationId: string;
  userId: string;
  partnerId: string;
  live: ChatLive;
  onChanged: () => void;
}

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many.replace("#", String(count)));

/**
 * Everything you can do to messages. Each change shows on screen at once,
 * then is saved; if saving fails it is put back and the reason is shown.
 */
export function useMessageActions({ conversationId: id, userId, partnerId, live, onChanged }: ActionOptions) {
  const { setMessages, setPinned, broadcast, bumpMedia, hiddenIds } = live;
  const drafts = useRef(new Map<string, Draft>());
  const actionsUrl = `/api/chat/${id}/message-actions`;
  const messagesUrl = `/api/chat/${id}/messages`;

  /**
   * If another tab signed in to a different account, this tab would send as that account.
   * Reload instead, so messages always come from the person on screen.
   */
  const sameAccount = useCallback(async () => {
    const { data } = await createClient().auth.getSession();
    if (data.session?.user.id === userId) return true;
    toast.error("You signed in to another account in a different tab. Reloading.");
    window.setTimeout(() => window.location.reload(), 900);
    return false;
  }, [userId]);

  /** Shares a saved message with their screen now, without waiting for the database. */
  const announce = (message: ChatMessage, senderId = userId) => broadcast("message", toRow(message, senderId));

  /** Saves a message in one trip, straight to the database, falling back to the API. */
  async function save(messageId: string, draft: Draft, mediaUrl?: string): Promise<ChatMessage> {
    const { data, error } = await createClient().rpc("send_chat_message", {
      p_id: messageId,
      p_conversation_id: id,
      p_type: draft.type,
      p_content: draft.content,
      p_media_url: mediaUrl ?? null,
      p_reply_to_id: draft.replyToId ?? null,
    });
    if (!error && data) return toChatMessage(data as MessageRow, userId);
    if (error && error.code !== "PGRST202" && error.code !== "42883") throw new Error(error.message || "Your message couldn't be sent.");
    return appFetch<ChatMessage>(messagesUrl, { method: "POST", body: { id: messageId, type: draft.type, content: draft.content, mediaUrl, replyToId: draft.replyToId } });
  }

  async function deliver(messageId: string, draft: Draft) {
    try {
      if (!(await sameAccount())) throw new Error("Signed in to another account.");

      let mediaUrl: string | undefined;
      if (draft.file) {
        // Photos go to this chat's folder in storage, through a one-time link from our API.
        const photo = await shrinkPhoto(draft.file);
        mediaUrl = await uploadToStorage(
          () => appFetch<{ uploadUrl: string; publicUrl: string }>(`/api/chat/${id}/upload`, { method: "POST", body: { contentType: photo.type, size: photo.size } }),
          photo,
          (progress) => setMessages((current) => updateMessages(current, [messageId], (item) => ({ ...item, progress }))),
        );
      }

      const saved = await save(messageId, draft, mediaUrl);
      drafts.current.delete(messageId);
      setMessages((current) => mergeMessages(current ?? [], [saved]));
      announce(saved);
      if (draft.type !== "text" || /https?:\/\//i.test(draft.content)) bumpMedia();
    } catch (sendError) {
      setMessages((current) => updateMessages(current, [messageId], (item) => ({ ...item, pending: false, failed: true })));
      toast.error(errorMessage(sendError, "Your message couldn't be sent."));
      onChanged();
    }
  }

  /** Shows your message at once with its final id, so the server copy replaces it in place. */
  function send(draft: Draft) {
    const messageId = crypto.randomUUID();
    drafts.current.set(messageId, draft);
    live.resetTyping();
    const preview = draftMessage({ id: messageId, conversationId: id, type: draft.type, content: draft.content, mediaUrl: draft.file ? URL.createObjectURL(draft.file) : null, replyToId: draft.replyToId ?? null, progress: draft.file ? 0 : undefined });
    setMessages((current) => [...(current ?? []), preview]);
    void deliver(messageId, draft);
  }

  function retry(message: LocalMessage) {
    const draft = drafts.current.get(message.id);
    if (!draft) return;
    setMessages((current) => updateMessages(current, [message.id], (item) => ({ ...item, failed: false, pending: true })));
    void deliver(message.id, draft);
  }

  async function react(message: LocalMessage, emoji: string | null) {
    const before = message.reactions ?? [];
    setMessages((current) => updateMessages(current, [message.id], (item) => ({ ...item, reactions: applyReaction(item.reactions ?? [], emoji, true) })));
    try {
      await appFetch(actionsUrl, { method: "POST", body: { action: "react", messageId: message.id, emoji } });
      broadcast("reaction", { userId, messageId: message.id, emoji });
    } catch (reactError) {
      setMessages((current) => updateMessages(current, [message.id], (item) => ({ ...item, reactions: before })));
      toast.error(errorMessage(reactError, "Your reaction couldn't be saved."));
    }
  }

  async function setPin(message: LocalMessage, pin: boolean) {
    const shown = { ...message, pinnedAt: pin ? new Date().toISOString() : null };
    setMessages((current) => updateMessages(current, [message.id], () => shown));
    setPinned((current) => withPin(current, shown));
    try {
      const saved = await appFetch<ChatMessage | null>(actionsUrl, { method: "POST", body: { action: "pin", messageId: message.id, pinned: pin } });
      if (saved) {
        setMessages((current) => mergeMessages(current ?? [], [saved]));
        setPinned((current) => withPin(current, saved));
        announce(saved, message.mine ? userId : partnerId);
      }
      toast.success(pin ? "Message pinned for both of you." : "Message unpinned.");
      return true;
    } catch (pinError) {
      setMessages((current) => updateMessages(current, [message.id], () => message));
      setPinned((current) => withPin(current, message));
      toast.error(errorMessage(pinError, "The pin couldn't be saved."));
      return false;
    }
  }

  async function setStars(items: LocalMessage[], star: boolean) {
    const ids = items.map((item) => item.id);
    setMessages((current) => updateMessages(current, ids, (item) => ({ ...item, starred: star })));
    try {
      await appFetch(actionsUrl, { method: "POST", body: { action: "star", ids, starred: star } });
      toast.success(star ? plural(ids.length, "Message starred.", "# messages starred.") : plural(ids.length, "Star removed.", "Stars removed."));
      return true;
    } catch (starError) {
      setMessages((current) => updateMessages(current, ids, (item) => ({ ...item, starred: !star })));
      toast.error(errorMessage(starError, "Unable to update your stars."));
      return false;
    }
  }

  /** Deletes for you only, or for both of you. The messages go at once and come back if it fails. */
  async function remove(items: LocalMessage[], scope: "me" | "everyone") {
    const ids = items.map((item) => item.id);
    if (!ids.length) return;
    const cleared = items.map((item) => ({ ...item, deleted: true, content: "", mediaUrl: null, editedAt: null }));

    if (scope === "everyone") {
      setMessages((current) => mergeMessages(current ?? [], cleared));
      setPinned((current) => current.filter((item) => !ids.includes(item.id)));
    } else {
      ids.forEach((messageId) => hiddenIds.current.add(messageId));
      setMessages((current) => current?.filter((item) => !ids.includes(item.id)) ?? current);
    }

    try {
      await appFetch(messagesUrl, { method: "DELETE", body: { ids, scope } });
      if (scope === "everyone") cleared.forEach((item) => announce(item));
      bumpMedia();
      toast.success(plural(ids.length, "Message deleted.", "# messages deleted."));
    } catch (deleteError) {
      ids.forEach((messageId) => hiddenIds.current.delete(messageId));
      setMessages((current) => mergeMessages(current ?? [], items));
      setPinned((current) => items.reduce(withPin, current));
      toast.error(errorMessage(deleteError, "Unable to delete."));
    }
  }

  async function saveEdit(target: LocalMessage, content: string) {
    setMessages((current) => updateMessages(current, [target.id], (item) => ({ ...item, content, editedAt: new Date().toISOString() })));
    try {
      const saved = await appFetch<ChatMessage>(messagesUrl, { method: "PATCH", body: { id: target.id, content } });
      setMessages((current) => mergeMessages(current ?? [], [saved]));
      announce(saved);
    } catch (editError) {
      setMessages((current) => updateMessages(current, [target.id], (item) => ({ ...item, content: target.content, editedAt: target.editedAt })));
      toast.error(errorMessage(editError, "Unable to edit this message."));
    }
  }

  return { sameAccount, announce, send, retry, react, setPin, setStars, remove, saveEdit };
}

export type MessageActions = ReturnType<typeof useMessageActions>;
