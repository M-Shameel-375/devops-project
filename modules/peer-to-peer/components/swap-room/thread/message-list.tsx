"use client";

import { Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PersonAvatar } from "@/modules/peer-to-peer/components/people/person-bits";
import { messagePreview, type ConversationSummary } from "@/shared/chat/chat";
import { dayLabel, MessageBubble, TypingRow, type LocalMessage, type MessageAction, type QuoteInfo } from "@/shared/chat/chat-parts";
import { AiAnswerBubble, AiPrivateQuestion, AiThinkingRow } from "../ai-parts";
import { GROUP_WITHIN_MS, type TimelineItem } from "./thread-utils";

export interface MessageHandlers {
  onAction: (action: MessageAction, message: LocalMessage) => void;
  onJumpTo: (messageId: string) => void;
  onOpenImage: (message: LocalMessage) => void;
  onReact: (message: LocalMessage, emoji: string | null) => void;
  onRetry: (message: LocalMessage) => void;
  onToggleSelect: (message: LocalMessage) => void;
  /** Deletes an AI answer: a private one from your AI history, a shared one from the chat. */
  onDeleteAi: (message: TimelineItem) => void;
  onShareAi: (exchangeId: string) => void;
}

interface MessageListProps {
  summary: ConversationSummary;
  avatar: ReactNode;
  timeline: TimelineItem[];
  hasMore: boolean;
  loadingOlder: boolean;
  onLoadOlder: () => void;
  /** Set while searching: the term to mark in messages. */
  searchTerm?: string;
  highlightIds: (string | null | undefined)[];
  selected: Set<string> | null;
  canEdit: (message: LocalMessage) => boolean;
  thinkingLabel: string | null;
  typing: boolean;
  handlers: MessageHandlers;
}

/** Two messages from the same person within a few minutes sit together, without a gap. */
function isGrouped(previous: TimelineItem | undefined, message: TimelineItem, showDay: boolean) {
  if (!previous || showDay || previous.mine !== message.mine) return false;
  if (previous.type === "system" || message.type === "system" || previous.ai || message.ai || previous.aiPrivate || message.aiPrivate) return false;
  return new Date(message.createdAt).getTime() - new Date(previous.createdAt).getTime() < GROUP_WITHIN_MS;
}

/** The messages of a chat, with day labels, older-message loading and the AI's answers. */
export function MessageList({ summary, avatar, timeline, hasMore, loadingOlder, onLoadOlder, searchTerm, highlightIds, selected, canEdit, thinkingLabel, typing, handlers }: MessageListProps) {
  const { person } = summary;
  const firstName = person.name.split(" ")[0];
  const open = summary.state === "open";
  const byId = new Map(timeline.map((item) => [item.id, item]));
  const quoteFor = (replyToId: string): QuoteInfo => {
    const quoted = byId.get(replyToId);
    return quoted ? { id: quoted.id, name: quoted.mine ? "You" : firstName, preview: messagePreview(quoted) || "Photo" } : { id: replyToId, name: "Earlier message", preview: "Tap to find it" };
  };

  return (
    <>
      {searchTerm && hasMore && <p className="mb-2 text-center text-xs text-(--text-muted)">Search covers the messages loaded so far. Load earlier messages to search further back.</p>}
      {hasMore && (
        <div className="mb-3 flex h-8 justify-center">
          {loadingOlder ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-(--line) bg-(--surface) px-3 py-1 text-xs font-semibold text-(--text-muted) shadow-(--shadow-sm)">
              <Loader2 className="animate-spin" size={13} /> Loading earlier messages
            </span>
          ) : (
            <Button onClick={onLoadOlder} size="xs" type="button" variant="ghost">Load earlier messages</Button>
          )}
        </div>
      )}
      {!hasMore && timeline.length > 0 && <p className="mb-3 text-center text-xs text-(--text-subtle)">This is the start of your chat with {firstName}.</p>}

      {timeline.length === 0 && (
        <div className="mx-auto mt-6 grid max-w-sm animate-in justify-items-center rounded-xl border border-(--line) bg-(--surface) p-5 text-center duration-300 fade-in">
          <PersonAvatar person={person} size="lg" />
          <h2 className="mt-3 font-heading text-lg font-semibold">Say hello to {firstName}</h2>
          <p className="mt-1 text-sm text-(--text-muted)">Agree on goals in the plan, then schedule your first session. Share links, code or photos of your notes here.</p>
        </div>
      )}

      <ul className="grid grid-cols-[minmax(0,1fr)] gap-0.5">
        <AnimatePresence initial={false}>
          {timeline.map((message, index) => {
            const previous = timeline[index - 1];
            const showDay = !previous || dayLabel(previous.createdAt) !== dayLabel(message.createdAt);
            const grouped = isGrouped(previous, message, showDay);
            const highlighted = highlightIds.includes(message.id);

            return (
              <motion.li animate={{ opacity: 1, y: 0 }} className={cn("scroll-mt-24", !grouped && (message.type === "system" || previous?.type === "system" ? "mt-1.5" : "mt-2"))} id={`msg-${message.id}`} initial={{ opacity: 0, y: 6 }} key={message.id} transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}>
                {showDay && (
                  <div className="my-2 flex justify-center">
                    <span className="rounded-full border border-(--line) bg-(--surface) px-3 py-1 text-xs font-semibold text-(--text-muted) shadow-(--shadow-sm)">{dayLabel(message.createdAt)}</span>
                  </div>
                )}
                {message.ai ? (
                  <AiAnswerBubble
                    askedBy={message.aiPrivate || message.mine ? "you" : firstName}
                    content={message.content}
                    createdAt={message.createdAt}
                    highlighted={highlighted}
                    onDelete={() => handlers.onDeleteAi(message)}
                    onShare={message.aiPrivate && open ? () => handlers.onShareAi(message.aiPrivate!.exchangeId) : undefined}
                    prompt={!message.aiPrivate && previous?.id !== message.replyToId ? message.ai.prompt : null}
                    scope={message.aiPrivate ? "private" : "shared"}
                    shared={Boolean(message.aiPrivate?.sharedMessageId)}
                  />
                ) : message.aiPrivate ? (
                  <AiPrivateQuestion createdAt={message.createdAt} highlighted={highlighted} pending={message.aiPrivate.pending} question={message.content} />
                ) : (
                  <MessageBubble
                    avatar={avatar}
                    canEdit={canEdit(message)}
                    canReact={open}
                    grouped={grouped}
                    highlighted={highlighted}
                    message={message}
                    name={person.name}
                    onAction={handlers.onAction}
                    onJumpTo={handlers.onJumpTo}
                    onOpenImage={handlers.onOpenImage}
                    onReact={handlers.onReact}
                    onRetry={handlers.onRetry}
                    onToggleSelect={handlers.onToggleSelect}
                    quote={message.replyToId ? quoteFor(message.replyToId) : null}
                    searchTerm={searchTerm}
                    selected={Boolean(selected?.has(message.id))}
                    selecting={Boolean(selected)}
                  />
                )}
              </motion.li>
            );
          })}
        </AnimatePresence>
        {thinkingLabel && <li className="mt-2"><AiThinkingRow label={thinkingLabel} /></li>}
        {typing && <li><TypingRow avatar={avatar} name={firstName} /></li>}
      </ul>
    </>
  );
}
