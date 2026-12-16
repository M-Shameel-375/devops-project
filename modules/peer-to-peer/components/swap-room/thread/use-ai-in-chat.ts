"use client";

import { useState } from "react";
import { toast } from "sonner";

import { stripAiTag, type AiVisibility, type AiVisibilityPref } from "@/shared/ai/ai";
import type { ChatMessage } from "@/shared/chat/chat";
import type { ChatAi } from "../use-chat-ai";
import { draftMessage, mergeMessages } from "./thread-utils";
import type { ChatLive } from "./use-chat-live";
import type { MessageActions } from "./use-message-actions";

interface AiInChatOptions {
  conversationId: string;
  userId: string;
  partnerFirstName: string;
  chatOpen: boolean;
  visibilityPref: AiVisibilityPref;
  ai: ChatAi;
  live: ChatLive;
  actions: MessageActions;
}

/**
 * @ai questions typed in the chat. Private ones stay on your screen; shared ones post
 * your question like any message, and the AI's answer follows it for both of you.
 */
export function useAiInChat({ conversationId, userId, partnerFirstName, chatOpen, visibilityPref, ai, live, actions }: AiInChatOptions) {
  // A question waiting for you to choose who sees the answer.
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [answering, setAnswering] = useState(false);
  const { setMessages, broadcast } = live;

  /** Sends an @ai question, after asking who should see it when that isn't set yet. */
  function ask(text: string) {
    if (stripAiTag(text).length < 2) {
      toast.error("Write your question after @ai.");
      return;
    }
    if (visibilityPref === "ask") setPendingQuestion(text);
    else void run(text, visibilityPref === "shared" && !chatOpen ? "private" : visibilityPref);
  }

  async function run(text: string, visibility: AiVisibility) {
    if (!(await actions.sameAccount())) return;
    setAnswering(true);
    try {
      if (visibility === "private") {
        await ai.ask({ question: text, visibility, mode: "inline" });
        return;
      }

      // Your question shows at once, like any message. The answer follows it.
      const questionId = crypto.randomUUID();
      setMessages((current) => [...(current ?? []), draftMessage({ id: questionId, conversationId, type: "text", content: text })]);
      broadcast("ai", { userId, thinking: true });
      const result = await ai.ask({ question: text, visibility, mode: "inline", questionId });
      broadcast("ai", { userId, thinking: false });

      if (!result) {
        // Not sent. If the server did post the question, the live connection brings it back.
        setMessages((current) => current?.filter((item) => !(item.id === questionId && item.pending)) ?? current);
        return;
      }
      const incoming = [result.question, result.message].filter(Boolean) as ChatMessage[];
      setMessages((current) => mergeMessages(current ?? [], incoming));
      incoming.forEach((message) => actions.announce(message));
    } finally {
      setAnswering(false);
    }
  }

  /** Posts an AI answer into the chat for both people, from the AI panel or a private answer. */
  function postShared(message: ChatMessage) {
    setMessages((current) => (current ? mergeMessages(current, [message]) : current));
    actions.announce(message);
    toast.success(`Shared in the chat with ${partnerFirstName}.`);
  }

  async function shareInline(exchangeId: string) {
    const exchange = ai.inline.find((item) => item.id === exchangeId);
    if (!exchange) return;
    const message = await ai.share(exchange);
    if (message) postShared(message);
  }

  /** The note under the message box saying who will see the answer. */
  const hint =
    visibilityPref === "private" ? "only you will see it"
      : visibilityPref === "shared" && chatOpen ? `${partnerFirstName} will see it too`
        : visibilityPref === "shared" ? "only you will see it (this chat is closed)"
          : "you'll choose who sees it";

  return { ask, run, answering, pendingQuestion, setPendingQuestion, postShared, shareInline, hint };
}
