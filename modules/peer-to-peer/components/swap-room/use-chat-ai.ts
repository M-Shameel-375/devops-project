"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { appFetch } from "@/lib/app-api";
import type { AiExchange, AiNote, AiPanelData, AiSource, AiVisibility } from "@/shared/ai/ai";
import type { ChatMessage } from "@/shared/chat/chat";

/** A private exchange still waiting for its answer. */
export interface PendingExchange extends AiExchange {
  pending?: boolean;
}

export interface ChatAi {
  data: AiPanelData | null;
  error: string;
  inline: PendingExchange[];
  panel: PendingExchange[];
  /** True while a question asked in the AI panel is being answered. @ai questions in the chat show their own row there. */
  thinking: boolean;
  /** Sends a question. Shared inline answers come back as chat messages. */
  ask: (input: { question: string; visibility: AiVisibility; mode: AiSource; questionId?: string }) => Promise<{ question?: ChatMessage | null; message?: ChatMessage } | null>;
  makeNotes: () => Promise<void>;
  makingNotes: boolean;
  remove: (id: string, kind: "answer" | "note") => Promise<void>;
  share: (exchange: AiExchange) => Promise<ChatMessage | null>;
}

/** Loaded once per chat in this tab, so opening the panel again is instant. */
const cache = new Map<string, AiPanelData>();

export function useChatAi(conversationId: string): ChatAi {
  const [data, setData] = useState<AiPanelData | null>(() => cache.get(conversationId) ?? null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<PendingExchange[]>([]);
  const [thinking, setThinking] = useState(false);

  const [makingNotes, setMakingNotes] = useState(false);

  const update = useCallback(
    (next: (current: AiPanelData) => AiPanelData) =>
      setData((current) => {
        if (!current) return current;
        const value = next(current);
        cache.set(conversationId, value);
        return value;
      }),
    [conversationId],
  );

  useEffect(() => {
    let cancelled = false;
    appFetch<AiPanelData>(`/api/chat/${conversationId}/ai`)
      .then((result) => {
        if (cancelled) return;
        cache.set(conversationId, result);
        setData(result);
        setError("");
      })
      .catch((loadError: Error) => !cancelled && setError(loadError.message));
    return () => {
      cancelled = true;
    };
  }, [conversationId]);

  const ask: ChatAi["ask"] = useCallback(
    async ({ question, visibility, mode, questionId }) => {
      const tempId = `pending-${crypto.randomUUID()}`;
      if (visibility === "private") {
        setPending((current) => [...current, { id: tempId, question: question.replace(/^\s*@ai\b[\s,:]*/i, ""), answer: "", createdAt: new Date().toISOString(), sharedMessageId: null, source: mode, pending: true }]);
      }
      if (mode === "panel") setThinking(true);
      try {
        const result = await appFetch<{ exchange?: AiExchange; question?: ChatMessage | null; message?: ChatMessage; asksLeft: number }>(`/api/chat/${conversationId}/ai`, {
          method: "POST",
          body: { question, visibility, mode, questionId },
        });
        update((current) => ({
          ...current,
          ...(result.exchange ? (result.exchange.source === "panel" ? { panel: [...current.panel, result.exchange] } : { inline: [...current.inline, result.exchange] }) : {}),
          limits: { ...current.limits, asksLeft: result.asksLeft },
        }));
        return { question: result.question, message: result.message };
      } catch (askError) {
        toast.error((askError as Error).message);
        return null;
      } finally {
        setPending((current) => current.filter((item) => item.id !== tempId));
        if (mode === "panel") setThinking(false);
      }
    },
    [conversationId, update],
  );

  const makeNotes = useCallback(async () => {
    setMakingNotes(true);
    try {
      const result = await appFetch<{ note: AiNote; notesLeft: number }>(`/api/chat/${conversationId}/ai/notes`, { method: "POST", body: { visibility: "private" } });
      update((current) => ({ ...current, notes: [result.note, ...current.notes], limits: { ...current.limits, notesLeft: result.notesLeft } }));
    } catch (notesError) {
      toast.error((notesError as Error).message);
    } finally {
      setMakingNotes(false);
    }
  }, [conversationId, update]);

  const remove = useCallback(
    async (id: string, kind: "answer" | "note") => {
      try {
        await appFetch(`/api/chat/${conversationId}/ai/${id}${kind === "note" ? "?kind=note" : ""}`, { method: "DELETE" });
        update((current) =>
          kind === "note"
            ? { ...current, notes: current.notes.filter((item) => item.id !== id) }
            : { ...current, inline: current.inline.filter((item) => item.id !== id), panel: current.panel.filter((item) => item.id !== id) },
        );
      } catch (removeError) {
        toast.error((removeError as Error).message);
      }
    },
    [conversationId, update],
  );

  const share = useCallback(
    async (exchange: AiExchange) => {
      try {
        const result = await appFetch<{ message: ChatMessage }>(`/api/chat/${conversationId}/ai/${exchange.id}`, { method: "POST" });
        const mark = (list: AiExchange[]) => list.map((item) => (item.id === exchange.id ? { ...item, sharedMessageId: result.message.id } : item));
        update((current) => ({ ...current, inline: mark(current.inline), panel: mark(current.panel) }));
        return result.message;
      } catch (shareError) {
        toast.error((shareError as Error).message);
        return null;
      }
    },
    [conversationId, update],
  );

  return {
    data,
    error,
    inline: [...(data?.inline ?? []), ...pending.filter((item) => item.source === "inline")],
    panel: [...(data?.panel ?? []), ...pending.filter((item) => item.source === "panel")],
    thinking,
    ask,
    makeNotes,
    makingNotes,
    remove,
    share,
  };
}
