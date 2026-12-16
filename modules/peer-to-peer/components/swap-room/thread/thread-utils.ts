import { appFetch } from "@/lib/app-api";
import { MAX_PINNED, type ChatMessage, type ConversationDetail, type MessageReaction, type MessageRow } from "@/shared/chat/chat";
import type { LocalMessage } from "@/shared/chat/chat-parts";

export const GROUP_WITHIN_MS = 5 * 60 * 1000;
export const HIGHLIGHT_MS = 1600;
export const JUMP_MAX_PAGES = 20;

// Photos are resized in the browser before upload, so they send in a fraction of the time.
const PHOTO_MAX_SIDE = 1600;
const PHOTO_QUALITY = 0.85;

/** A chat message, or one of your private @ai questions and answers shown between them. */
export type TimelineItem = LocalMessage & { aiPrivate?: { exchangeId: string; role: "question" | "answer"; pending?: boolean; sharedMessageId: string | null } };

export interface CachedThread {
  messages: LocalMessage[];
  hasMore: boolean;
  pinned: LocalMessage[];
}

/** Conversations opened in this tab. Coming back to one shows it at once, then it refreshes. */
export const threadCache = new Map<string, CachedThread>();
const prefetching = new Set<string>();

/**
 * Starts loading a chat before it's opened, for example when the pointer moves over it
 * in the list. Opening it then shows the messages at once.
 */
export function prefetchThread(id: string) {
  if (threadCache.has(id) || prefetching.has(id)) return;
  prefetching.add(id);
  appFetch<ConversationDetail>(`/api/chat/${id}`)
    .then((detail) => {
      if (!threadCache.has(id)) threadCache.set(id, { messages: detail.messages, hasMore: detail.hasMore, pinned: detail.pinned ?? [] });
    })
    .catch(() => undefined)
    .finally(() => prefetching.delete(id));
}

/** Shrinks big photos to a sensible size. GIFs and small images are sent as they are. */
export async function shrinkPhoto(file: File): Promise<File> {
  if (file.type === "image/gif" || file.size < 400 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", PHOTO_QUALITY));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file;
  }
}

/** Adds or replaces messages by id, keeping them in time order. */
export function mergeMessages(current: LocalMessage[], incoming: LocalMessage[]) {
  const byId = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) {
    const existing = byId.get(message.id);
    byId.set(message.id, {
      ...existing,
      ...message,
      // A tick never goes backwards, whichever update arrives first.
      deliveredAt: message.deliveredAt ?? existing?.deliveredAt ?? null,
      readAt: message.readAt ?? existing?.readAt ?? null,
      // Keep the local preview until the uploaded photo is ready, so it doesn't flicker.
      mediaUrl: message.deleted ? null : (message.mediaUrl ?? existing?.mediaUrl ?? null),
      pending: false,
      failed: false,
      progress: undefined,
      reactions: message.reactions ?? existing?.reactions ?? [],
      starred: message.starred ?? existing?.starred ?? false,
    });
  }
  // Times can arrive in slightly different formats, so compare them as dates.
  return [...byId.values()].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

/** Changes the messages with these ids, leaving the rest as they are. */
export function updateMessages(list: LocalMessage[] | null, ids: string[], change: (message: LocalMessage) => LocalMessage) {
  return list?.map((item) => (ids.includes(item.id) ? change(item) : item)) ?? list;
}

/**
 * Applies one person's reaction change to a message's list.
 * A chat has two people, so the other person's share of a count is everything that isn't yours.
 */
export function applyReaction(list: MessageReaction[], emoji: string | null, byMe: boolean): MessageReaction[] {
  const next = list
    .map((item) => (byMe ? (item.mine ? { ...item, count: item.count - 1, mine: false } : item) : item.count - (item.mine ? 1 : 0) > 0 ? { ...item, count: item.count - 1 } : item))
    .filter((item) => item.count > 0);
  if (!emoji) return next;
  const found = next.find((item) => item.emoji === emoji);
  return found ? next.map((item) => (item === found ? { ...item, count: item.count + 1, mine: item.mine || byMe } : item)) : [...next, { emoji, count: 1, mine: byMe }];
}

/** Keeps the pinned list in step with a message: newest pin first, three at most. */
export function withPin(list: LocalMessage[], message: LocalMessage) {
  const rest = list.filter((item) => item.id !== message.id);
  if (!message.pinnedAt || message.deleted) return rest;
  return [message, ...rest].sort((a, b) => (b.pinnedAt ?? "").localeCompare(a.pinnedAt ?? "")).slice(0, MAX_PINNED);
}

/** A new message of yours, shown before the server has it. */
export function draftMessage(fields: Pick<LocalMessage, "id" | "conversationId" | "type" | "content"> & Partial<LocalMessage>): LocalMessage {
  return { mine: true, mediaUrl: null, createdAt: new Date().toISOString(), deliveredAt: null, readAt: null, deleted: false, replyToId: null, editedAt: null, pinnedAt: null, reactions: [], starred: false, pending: true, ...fields };
}

export const longWhen = (value: string | null) =>
  value ? new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value)) : "Not yet";

/** A message in the database's shape, for sending to the other screen over realtime. */
export const toRow = (message: ChatMessage, senderId: string): MessageRow => ({
  id: message.id,
  conversation_id: message.conversationId,
  sender_id: senderId,
  content: message.content,
  message_type: message.type,
  media_url: message.mediaUrl,
  created_at: message.createdAt,
  delivered_at: message.deliveredAt,
  read_at: message.readAt,
  deleted_at: message.deleted ? message.createdAt : null,
  reply_to_id: message.replyToId,
  edited_at: message.editedAt,
  pinned_at: message.pinnedAt,
  is_ai: Boolean(message.ai),
  ai_prompt: message.ai?.prompt ?? null,
});

/** Adds your private @ai questions and answers between the chat's messages, only on your screen. */
export function buildTimeline(messages: LocalMessage[], inline: { id: string; question: string; answer: string; createdAt: string; pending?: boolean; sharedMessageId: string | null }[], conversationId: string, hasMore: boolean): TimelineItem[] {
  const oldest = hasMore && messages[0] ? Date.parse(messages[0].createdAt) : 0;
  const base = { conversationId, type: "text" as const, mediaUrl: null, deliveredAt: null, readAt: null, deleted: false, replyToId: null, editedAt: null, pinnedAt: null, reactions: [], starred: false };
  const extra = inline
    .filter((item) => Date.parse(item.createdAt) >= oldest)
    .flatMap((item): TimelineItem[] => {
      const tag = { exchangeId: item.id, pending: item.pending, sharedMessageId: item.sharedMessageId };
      const question: TimelineItem = { ...base, id: `aiq-${item.id}`, mine: true, content: item.question, createdAt: item.createdAt, aiPrivate: { ...tag, role: "question" } };
      if (item.pending) return [question];
      const answer: TimelineItem = { ...base, id: `aia-${item.id}`, mine: false, content: item.answer, createdAt: new Date(Date.parse(item.createdAt) + 1).toISOString(), ai: { prompt: item.question }, aiPrivate: { ...tag, role: "answer" } };
      return [question, answer];
    });
  return extra.length ? [...messages, ...extra].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)) : messages;
}
