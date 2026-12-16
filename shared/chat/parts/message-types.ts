import { type ChatMessage } from "@/shared/chat/chat";

/** A message on screen. Ones you just sent carry their sending state until the server answers. */
export interface LocalMessage extends ChatMessage {
  pending?: boolean;
  failed?: boolean;
  /** Upload progress of a photo you're sending, 0 to 100. */
  progress?: number;
}

export interface Draft {
  type: "text" | "code" | "image";
  content: string;
  file?: File;
  replyToId?: string;
}

export type MessageAction = "reply" | "copy" | "edit" | "pin" | "star" | "info" | "select" | "delete" | "report";

/** The quoted message shown above a reply. */
export interface QuoteInfo {
  id: string;
  name: string;
  preview: string;
}
