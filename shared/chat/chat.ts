/** Chat shapes and limits, shared by the API routes and the UI. */

import type { PersonSummary } from "@/shared/people/types";

export type ChatMessageType = "text" | "image" | "code" | "system";
export type ChatState = "open" | "locked" | "ended" | "blocked_by_you" | "blocked_you";

export interface ChatMessage {
  id: string;
  conversationId: string;
  mine: boolean;
  type: ChatMessageType;
  content: string;
  mediaUrl: string | null;
  createdAt: string;
  deliveredAt: string | null;
  readAt: string | null;
  deleted: boolean;
  /** The message this one answers, when it's a reply. */
  replyToId: string | null;
  editedAt: string | null;
  /** Set while the message is pinned to the top of the chat. */
  pinnedAt: string | null;
  /** Filled in by the API. Live updates leave them as they were. */
  reactions?: MessageReaction[];
  /** Saved by you. Only you can see your stars. */
  starred?: boolean;
  /** Set when this is an AI answer shared with both people. Holds the question that was asked. */
  ai?: { prompt: string } | null;
}

export interface MessageReaction {
  emoji: string;
  count: number;
  mine: boolean;
}

export interface ConversationSummary {
  id: string;
  swapRequestId: string | null;
  person: PersonSummary;
  youTeach: string | null;
  youLearn: string | null;
  state: ChatState;
  lockReason: string | null;
  unread: number;
  lastMessage: { preview: string; at: string; mine: boolean } | null;
  createdAt: string;
}

export interface ConversationDetail extends ConversationSummary {
  messages: ChatMessage[];
  hasMore: boolean;
  /** Pinned messages, newest first, even when they're older than the loaded page. */
  pinned: ChatMessage[];
}

/** A chat_messages row, as the API and the live connection both receive it. */
export interface MessageRow {
  id: string;
  conversation_id: string;
  sender_id: string | null;
  content: string;
  message_type: ChatMessageType;
  media_url: string | null;
  created_at: string;
  delivered_at: string | null;
  read_at: string | null;
  deleted_at: string | null;
  reply_to_id?: string | null;
  edited_at?: string | null;
  pinned_at?: string | null;
  is_ai?: boolean | null;
  ai_prompt?: string | null;
}

export function toChatMessage(row: MessageRow, userId: string): ChatMessage {
  const deleted = Boolean(row.deleted_at);
  return {
    id: row.id,
    conversationId: row.conversation_id,
    mine: row.sender_id === userId,
    type: row.message_type,
    content: deleted ? "" : row.content,
    mediaUrl: deleted ? null : row.media_url,
    createdAt: row.created_at,
    deliveredAt: row.delivered_at,
    readAt: row.read_at,
    deleted,
    replyToId: row.reply_to_id ?? null,
    editedAt: deleted ? null : (row.edited_at ?? null),
    pinnedAt: deleted ? null : (row.pinned_at ?? null),
    ai: row.is_ai && !deleted ? { prompt: row.ai_prompt ?? "" } : null,
  };
}

/** You can delete a message for both people for this long after sending it. */
export const DELETE_FOR_EVERYONE_MS = 48 * 60 * 60 * 1000;
/** You can edit a text message for this long after sending it. */
export const EDIT_WINDOW_MS = 15 * 60 * 1000;
/** Most messages you can select at once. */
export const MAX_SELECTED = 100;
/** Most messages a chat can have pinned. Pinning another unpins the oldest. */
export const MAX_PINNED = 3;
/** The quick reactions. The server accepts only these. */
export const REACTIONS = ["👍", "❤️", "😂", "😮", "🙏", "🎉"] as const;

export const MAX_MESSAGE_LENGTH = 2000;
/** Messages per page. The newest page opens first; older ones load as you scroll up. */
export const MESSAGE_PAGE_SIZE = 30;
export const MAX_CHAT_IMAGE_BYTES = 5 * 1024 * 1024;
export const CHAT_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
/** Photo links a message may carry: our Supabase Storage chat folder, or older UploadThing files. */
export const UPLOAD_URL = /^https:\/\/([a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/chat-media\/|[a-z0-9-]+\.ufs\.sh\/|utfs\.io\/)/i;

export const REPORT_REASONS = [
  { value: "harassment", label: "Harassment or abuse" },
  { value: "spam", label: "Spam or scam" },
  { value: "fraud", label: "Fraud or fake profile" },
  { value: "no_show", label: "Didn't show up to sessions" },
  { value: "inappropriate", label: "Inappropriate content" },
  { value: "other", label: "Something else" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["value"];

export const CHAT_STATE_TEXT: Record<Exclude<ChatState, "open">, string> = {
  locked: "An admin paused this chat.",
  ended: "This swap has ended, so the chat is read only.",
  blocked_by_you: "You blocked this person. Neither of you can send messages.",
  blocked_you: "You can't reply to this conversation.",
};

/** A short line for lists and notifications. */
/** A chat's last message for the list. An AI answer is the AI's, never "You: …", even when you asked. */
export function lastMessageOf(message: Pick<ChatMessage, "type" | "content" | "deleted" | "ai" | "mine" | "createdAt">) {
  return { preview: messagePreview(message), at: message.createdAt, mine: message.mine && !message.ai };
}

export function messagePreview(message: Pick<ChatMessage, "type" | "content" | "deleted" | "ai">) {
  if (message.deleted) return "Message deleted";
  if (message.ai) return `✨ AI: ${message.content}`;
  if (message.type === "image") return message.content ? `Photo: ${message.content}` : "Sent a photo";
  if (message.type === "code") return "Sent some code";
  return message.content;
}
