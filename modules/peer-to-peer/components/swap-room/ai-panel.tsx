"use client";

import { ClipboardList, Copy, Download, FileText, HelpCircle, ListChecks, Loader2, Send, Share2, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { toast } from "sonner";

import { ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MAX_AI_QUESTION, type AiNote } from "@/shared/ai/ai";
import { AiText } from "@/shared/ai/ai-text";
import type { ChatMessage } from "@/shared/chat/chat";
import { copyText, formatTime } from "@/shared/chat/chat-parts";
import { AiAvatar, AiThinkingRow } from "./ai-parts";
import type { ChatAi, PendingExchange } from "./use-chat-ai";

const first = (name: string) => name.split(" ")[0];

const QUICK = [
  { label: "Working plan", icon: ClipboardList, prompt: "Make a short working plan for our next sessions, based only on this chat." },
  { label: "What we agreed", icon: ListChecks, prompt: "List what we agreed in this chat: goals, times and how we'll work." },
  { label: "Open questions", icon: HelpCircle, prompt: "What questions or topics in this chat are still open or unanswered?" },
] as const;

function downloadNote(note: AiNote, partner: string) {
  const blob = new Blob([`# Skill-Verse notes with ${partner}\n\n${note.content}\n`], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `skill-verse-notes-${partner.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${note.createdAt.slice(0, 10)}.md`;
  link.click();
  URL.revokeObjectURL(url);
}

type Entry = { kind: "exchange"; at: string; item: PendingExchange } | { kind: "note"; at: string; item: AiNote };

/**
 * The AI panel opens where the swap plan sits. It is a private assistant for this chat:
 * it reads the conversation and makes notes, plans and summaries, nothing else.
 */
export function AiPanel({ ai, partnerName, open, inDrawer, onClose, onShared }: { ai: ChatAi; partnerName: string; open: boolean; inDrawer?: boolean; onClose: () => void; onShared: (message: ChatMessage) => void }) {
  const partner = first(partnerName);
  const [text, setText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const limits = ai.data?.limits;

  const entries = useMemo<Entry[]>(() => {
    const list: Entry[] = [
      ...ai.panel.map((item) => ({ kind: "exchange" as const, at: item.createdAt, item })),
      ...(ai.data?.notes ?? []).map((item) => ({ kind: "note" as const, at: item.createdAt, item })),
    ];
    return list.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  }, [ai.panel, ai.data?.notes]);

  // New answers scroll into view.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [entries.length, ai.thinking, ai.makingNotes]);

  const unavailable = limits && (!limits.configured ? "The AI assistant isn't set up yet." : !limits.assistantEnabled ? "The AI assistant is turned off by the Skill-Verse team right now." : "");
  const busy = ai.thinking || ai.makingNotes;

  async function send(prompt: string) {
    const question = prompt.trim();
    if (question.length < 2 || busy) return;
    setText("");
    await ai.ask({ question, visibility: "private", mode: "panel" });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void send(text);
  }

  function handleKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send(text);
    }
  }

  async function share(item: PendingExchange) {
    const message = await ai.share(item);
    if (message) {
      onShared(message);
      toast.success(`Shared in the chat with ${partner}.`);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-(--page-cool)">
      <header className={cn("flex shrink-0 items-center gap-2.5 border-b border-(--line) bg-(--surface) px-3 py-2.5", inDrawer && "pr-12")}>
        <AiAvatar size={30} />
        <span className="grid min-w-0 flex-1">
          <strong className="text-sm font-semibold">Skill-Verse AI</strong>
          <small className="truncate text-xs text-(--text-muted)">Private to you</small>
        </span>
        {limits && <span className="shrink-0 rounded-md bg-(--surface-3) px-1.5 py-0.5 text-[11px] font-semibold text-(--text-muted) tabular-nums" title="AI questions left today">{limits.asksLeft} left</span>}
        {!inDrawer && <Button aria-label="Close the AI panel" onClick={onClose} size="icon-sm" type="button" variant="ghost"><X size={16} /></Button>}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3" ref={scrollRef}>
        {ai.error && !ai.data && <ErrorNote message={ai.error} />}
        {!ai.data && !ai.error && <RowsSkeleton label="Loading the AI assistant" rows={3} />}

        {ai.data && entries.length === 0 && !busy && (
          <div className="grid justify-items-center gap-2 px-2 py-6 text-center">
            <AiAvatar size={40} />
            <strong className="mt-1 text-base">Ask about your chat with {partner}</strong>
            <p className="text-[13px] text-(--text-muted)">I read only this conversation, so you can make notes, a working plan or a quick summary. I won&apos;t add anything that isn&apos;t in the chat.</p>
          </div>
        )}

        <ol className="grid gap-3">
          {entries.map((entry) =>
            entry.kind === "exchange" ? (
              <li className="grid gap-1.5" key={entry.item.id}>
                <p className="ml-auto max-w-[90%] rounded-xl rounded-tr-md bg-(--surface-3) px-3 py-1.5 text-[13px] wrap-anywhere whitespace-pre-wrap">{entry.item.question}</p>
                {!entry.item.pending && (
                  <div className="rounded-xl border border-(--line) bg-(--surface) p-3 shadow-(--shadow-sm)">
                    <AiText text={entry.item.answer} />
                    <div className="mt-2 flex items-center gap-0.5 border-t border-(--line) pt-1.5">
                      <span className="mr-auto text-[11px] text-(--text-subtle)">{formatTime(entry.item.createdAt)}</span>
                      {open && !entry.item.sharedMessageId && <Button className="h-7 px-2 text-xs" onClick={() => void share(entry.item)} size="xs" title={`Post this in the chat for ${partner} too`} type="button" variant="ghost"><Share2 size={12} /> Share</Button>}
                      {entry.item.sharedMessageId && <span className="px-1.5 text-[11px] font-semibold text-(--success)">Shared</span>}
                      <Button aria-label="Copy" onClick={() => void copyText(entry.item.answer, "Copied.")} size="icon-xs" type="button" variant="ghost"><Copy size={13} /></Button>
                      <Button aria-label="Delete" onClick={() => void ai.remove(entry.item.id, "answer")} size="icon-xs" type="button" variant="ghost"><Trash2 size={13} /></Button>
                    </div>
                  </div>
                )}
              </li>
            ) : (
              <li className="rounded-xl border border-(--primary-soft-line) bg-(--surface) p-3 shadow-(--shadow-sm)" key={entry.item.id}>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-(--on-primary-soft)">
                  <FileText size={13} /> {entry.item.mine ? "Notes" : `${entry.item.by}'s notes`} · from {entry.item.messageCount} messages
                </p>
                <AiText text={entry.item.content} />
                <div className="mt-2 flex items-center gap-0.5 border-t border-(--line) pt-1.5">
                  <span className="mr-auto text-[11px] text-(--text-subtle)">{formatTime(entry.item.createdAt)}</span>
                  <Button aria-label="Copy the notes" onClick={() => void copyText(entry.item.content, "Notes copied.")} size="icon-xs" type="button" variant="ghost"><Copy size={13} /></Button>
                  <Button aria-label="Download the notes" onClick={() => downloadNote(entry.item, partner)} size="icon-xs" type="button" variant="ghost"><Download size={13} /></Button>
                  {entry.item.mine && <Button aria-label="Delete the notes" onClick={() => void ai.remove(entry.item.id, "note")} size="icon-xs" type="button" variant="ghost"><Trash2 size={13} /></Button>}
                </div>
              </li>
            ),
          )}
        </ol>
        {busy && <div className="mt-3"><AiThinkingRow label={ai.makingNotes ? "Reading your whole chat" : "Thinking"} /></div>}
      </div>

      <div className="shrink-0 border-t border-(--line) bg-(--surface) p-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))]">
        {unavailable ? (
          <p className="rounded-lg bg-(--surface-2) px-3 py-2.5 text-[13px] text-(--text-muted)">{unavailable}</p>
        ) : (
          <>
            <div className="mb-2 flex flex-wrap gap-1.5">
              <button
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-(--primary-soft-line) bg-(--primary-soft) px-2.5 py-1 text-xs font-semibold text-(--on-primary-soft) transition-opacity duration-150 disabled:opacity-50"
                disabled={busy || !limits?.notesEnabled || (limits?.notesLeft ?? 0) <= 0}
                onClick={() => void ai.makeNotes()}
                title={limits ? `${limits.notesLeft} of ${limits.dailyNotes} notes left today` : undefined}
                type="button"
              >
                <FileText size={12} /> Notes from this chat
              </button>
              {QUICK.map(({ label, icon: Icon, prompt }) => (
                <button className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-(--line) bg-(--surface-2) px-2.5 py-1 text-xs font-medium text-(--text-muted) transition-colors duration-150 hover:border-(--primary-solid) hover:text-(--text) disabled:opacity-50" disabled={busy} key={label} onClick={() => void send(prompt)} type="button">
                  <Icon size={12} /> {label}
                </button>
              ))}
            </div>
            <form className="flex items-end gap-1.5 rounded-xl border border-(--line-strong) bg-(--surface) p-1.5 focus-within:border-(--primary-solid) focus-within:ring-4 focus-within:ring-(--glow)" onSubmit={handleSubmit}>
              <textarea
                aria-label="Ask about this chat"
                className="max-h-32 min-h-8 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm [field-sizing:content] outline-none placeholder:text-(--text-subtle)"
                disabled={(limits?.asksLeft ?? 1) <= 0}
                maxLength={MAX_AI_QUESTION}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={handleKey}
                placeholder={(limits?.asksLeft ?? 1) <= 0 ? "No AI questions left today" : "Ask about this chat…"}
                rows={1}
                value={text}
              />
              <Button aria-label="Ask" className={cn(busy && "pointer-events-none")} disabled={busy || text.trim().length < 2} size="icon-sm" type="submit">
                {busy ? <Loader2 className="animate-spin" size={15} /> : <Send size={15} />}
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
