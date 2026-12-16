"use client";

import { Ban, Lock } from "lucide-react";
import Link from "next/link";

import { Modal } from "@/components/app-ui/modal";
import { BottomSheet } from "@/components/app-ui/sheet";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CHAT_STATE_TEXT, messagePreview, type ChatState, type ConversationSummary } from "@/shared/chat/chat";
import { formatTime, type LocalMessage } from "@/shared/chat/chat-parts";
import { CHAT_WALLPAPERS, setChatWallpaper } from "@/shared/chat/chat-prefs";
import { longWhen } from "./thread-utils";

export function WallpaperSheet({ open, current, onClose }: { open: boolean; current: string; onClose: () => void }) {
  return (
    <BottomSheet onClose={onClose} open={open} title="Chat wallpaper">
      <p className="mb-3 text-[13px] text-(--text-muted)">Applies to all your chats on this device.</p>
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
        {CHAT_WALLPAPERS.map((item) => (
          <button
            aria-pressed={current === item.id}
            className={cn("grid gap-1.5 rounded-xl border-2 p-1 text-[13px] font-semibold transition-colors duration-150", current === item.id ? "border-(--primary-solid)" : "border-transparent")}
            key={item.id}
            onClick={() => setChatWallpaper(item.id)}
            type="button"
          >
            <span className={cn("grid h-20 place-items-end rounded-lg border border-(--line) p-1.5", item.className)}>
              <span className="h-3 w-10 rounded-full bg-(--primary-soft) shadow-(--shadow-sm)" />
            </span>
            {item.label}
          </button>
        ))}
      </div>
    </BottomSheet>
  );
}

/** When a message of yours was sent, reached them and was read. */
export function MessageInfoModal({ message, onClose }: { message: LocalMessage | null; onClose: () => void }) {
  const rows: [string, string][] = message
    ? [["Sent", longWhen(message.createdAt)], ["Delivered", longWhen(message.deliveredAt)], ["Read", longWhen(message.readAt)], ...(message.editedAt ? [["Edited", formatTime(message.editedAt)] as [string, string]] : [])]
    : [];

  return (
    <Modal description="When your message was sent, reached them and was read." onClose={onClose} open={Boolean(message)} title="Message info">
      {message && (
        <div className="grid gap-3">
          <p className="line-clamp-3 rounded-xl bg-(--primary-soft) px-3.5 py-2 text-sm">{messagePreview(message) || "Photo"}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            {rows.map(([label, value]) => (
              <div className="contents" key={label}>
                <dt className="text-(--text-muted)">{label}</dt>
                <dd className="text-right font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </Modal>
  );
}

/** Asks whether to delete for you only, or for both of you when that's still allowed. */
export function DeleteMessagesModal({ items, partnerFirstName, forEveryone, onClose, onDelete }: { items: LocalMessage[] | null; partnerFirstName: string; forEveryone: boolean; onClose: () => void; onDelete: (scope: "me" | "everyone") => void }) {
  const many = (items?.length ?? 0) > 1;
  const description = forEveryone
    ? `Delete for everyone removes ${many ? "them" : "it"} for ${partnerFirstName} too.`
    : `${many ? "These are" : "This is"} only removed from your view. ${partnerFirstName} still sees ${many ? "them" : "it"}.`;

  return (
    <Modal description={description} onClose={onClose} open={Boolean(items)} title={many ? `Delete ${items!.length} messages?` : "Delete message?"}>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button onClick={onClose} type="button" variant="outline">Cancel</Button>
        <Button onClick={() => onDelete("me")} type="button" variant="outline">Delete for me</Button>
        {forEveryone && <Button onClick={() => onDelete("everyone")} type="button" variant="destructive">Delete for everyone</Button>}
      </div>
    </Modal>
  );
}

/** Replaces the message box when the chat can't take new messages, and says why. */
export function ClosedChatBar({ summary, onUnblock }: { summary: ConversationSummary; onUnblock: () => void }) {
  const text = summary.state === "locked" && summary.lockReason ? `${CHAT_STATE_TEXT.locked} Reason: ${summary.lockReason}` : CHAT_STATE_TEXT[summary.state as Exclude<ChatState, "open">];

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-(--line) bg-(--surface) px-4 py-3">
      <span className="flex items-center gap-2 text-sm text-(--text-muted)">
        {summary.state.startsWith("blocked") ? <Ban className="shrink-0" size={15} /> : <Lock className="shrink-0" size={15} />} {text}
      </span>
      {summary.state === "blocked_by_you" && <Button onClick={onUnblock} size="sm" type="button" variant="outline">Unblock</Button>}
      {summary.state === "ended" && <Button asChild size="sm" variant="outline"><Link href="/matches">Find a new swap</Link></Button>}
    </div>
  );
}
