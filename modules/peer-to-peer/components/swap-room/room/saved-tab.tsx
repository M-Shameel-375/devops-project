"use client";

import { MessageSquareText, Pin, Star } from "lucide-react";
import { useEffect, useState } from "react";

import { ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { appFetch } from "@/lib/app-api";
import { messagePreview, type ChatMessage } from "@/shared/chat/chat";
import { formatTime } from "@/shared/chat/chat-parts";
import { RoomInfo, Section, first } from "./room-shared";

/** Saved messages: what's pinned for both of you, and what you starred for yourself. */
export function SavedTab({ info, pinned, refreshKey, onShowInChat }: { info: RoomInfo; pinned: ChatMessage[]; refreshKey: number; onShowInChat: (messageId: string) => void }) {
  const [starred, setStarred] = useState<ChatMessage[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    appFetch<ChatMessage[]>(`/api/chat/${info.conversationId}/message-actions`)
      .then((list) => !cancelled && setStarred(list))
      .catch((loadError: Error) => !cancelled && setError(loadError.message));
    return () => {
      cancelled = true;
    };
  }, [info.conversationId, refreshKey]);

  const row = (message: ChatMessage) => (
    <li key={message.id}>
      <button className="flex w-full items-start gap-2.5 rounded-md p-1.5 text-left transition-colors duration-150 hover:bg-(--surface-2)" onClick={() => onShowInChat(message.id)} title="Show in chat" type="button">
        <span className="grid min-w-0 flex-1">
          <span className="line-clamp-2 text-[13px]">{messagePreview(message) || "Photo"}</span>
          <small className="text-xs text-(--text-subtle)">{message.mine ? "You" : first(info.partnerName)} · {new Date(message.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, {formatTime(message.createdAt)}</small>
        </span>
        <MessageSquareText className="mt-0.5 shrink-0 text-(--text-subtle)" size={14} />
      </button>
    </li>
  );

  return (
    <div className="grid gap-3">
      <Section icon={Pin} meta={String(pinned.length)} subtitle="Both of you see these at the top of the chat" title="Pinned">
        {pinned.length ? <ul>{pinned.map(row)}</ul> : <p className="text-[13px] text-(--text-muted)">Pin a message from its menu to keep it handy. Up to three stay pinned.</p>}
      </Section>
      <Section icon={Star} meta={starred ? String(starred.length) : undefined} subtitle="Only you can see your stars" title="Starred">
        {error && !starred && <ErrorNote message={error} />}
        {!starred && !error && <RowsSkeleton label="Loading starred messages" rows={2} />}
        {starred && (starred.length ? <ul>{starred.map(row)}</ul> : <p className="text-[13px] text-(--text-muted)">Star messages you want to find again, like links, notes or code.</p>)}
      </Section>
    </div>
  );
}
