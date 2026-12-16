/** AI assistant shapes and limits, shared by the API routes and the UI. */

export type AiVisibility = "private" | "shared";
/** What happens when you send @ai: ask each time, or always use one visibility. */
export type AiVisibilityPref = "ask" | AiVisibility;
export type AiSource = "inline" | "panel";

/** A message that starts with @ai goes to the AI. */
export const AI_TAG = /^\s*@ai\b[\s,:]*/i;
export const isAiPrompt = (text: string) => AI_TAG.test(text);
export const stripAiTag = (text: string) => text.replace(AI_TAG, "").trim();

export const MAX_AI_QUESTION = 500;

/** A private question and answer. Only the person who asked sees it. */
export interface AiExchange {
  id: string;
  question: string;
  answer: string;
  createdAt: string;
  /** The chat message it became, once shared with both people. */
  sharedMessageId: string | null;
  source: AiSource;
}

export interface AiNote {
  id: string;
  mine: boolean;
  /** First name of whoever made it, for notes the other person shared. */
  by: string;
  visibility: AiVisibility;
  content: string;
  messageCount: number;
  createdAt: string;
}

export interface AiLimits {
  configured: boolean;
  assistantEnabled: boolean;
  notesEnabled: boolean;
  asksLeft: number;
  dailyAsks: number;
  notesLeft: number;
  dailyNotes: number;
}

export interface AiPanelData {
  /** Private @ai questions in the chat, oldest first. */
  inline: AiExchange[];
  /** The AI panel conversation, oldest first. */
  panel: AiExchange[];
  notes: AiNote[];
  limits: AiLimits;
}
