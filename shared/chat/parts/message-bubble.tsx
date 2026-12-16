"use client";

import { AlertCircle, Check, CheckCheck, Clock3, Info, Pin, Reply, RotateCw, Star, ThumbsUp } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

import { isLocalImage } from "@/lib/image-src";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { LocalMessage, MessageAction, QuoteInfo } from "./message-types";
import { CodeBlock, formatTime, messageText, renderText } from "./message-content";
import { BubbleMenu, LONG_PRESS_MS, Reactions } from "./bubble-menu";

/** One tick when sent, two when it reached them, two coloured when they read it. */
export function Ticks({ message }: { message: LocalMessage }) {
  if (message.failed) return <span className="inline-flex items-center gap-1 font-semibold text-(--danger)"><AlertCircle size={12} /> Not sent</span>;
  if (message.pending) return <span aria-label="Sending" className="inline-flex" title="Sending"><Clock3 size={12} /></span>;

  const label = message.readAt ? `Seen ${formatTime(message.readAt)}` : message.deliveredAt ? "Delivered" : "Sent";

  return (
    <span aria-label={label} className="inline-flex" title={label}>
      {message.readAt ? <CheckCheck className="tick-read text-(--primary-text)" size={14} /> : message.deliveredAt ? <CheckCheck size={14} /> : <Check size={14} />}
    </span>
  );
}

export interface MessageBubbleProps {
  message: LocalMessage;
  avatar: ReactNode;
  name: string;
  grouped: boolean;
  quote: QuoteInfo | null;
  canEdit: boolean;
  /** Reactions and pins need an open chat. */
  canReact: boolean;
  selecting: boolean;
  selected: boolean;
  highlighted: boolean;
  /** Words to mark while searching the chat. */
  searchTerm?: string;
  onAction: (action: MessageAction, message: LocalMessage) => void;
  onReact: (message: LocalMessage, emoji: string | null) => void;
  onToggleSelect: (message: LocalMessage) => void;
  onOpenImage: (message: LocalMessage) => void;
  onJumpTo: (messageId: string) => void;
  onRetry: (message: LocalMessage) => void;
}

export function MessageBubble({ message, avatar, name, grouped, quote, canEdit, canReact, selecting, selected, highlighted, searchTerm, onAction, onReact, onToggleSelect, onOpenImage, onJumpTo, onRetry }: MessageBubbleProps) {
  const { mine } = message;
  const settled = !message.pending && !message.failed && !message.deleted;
  const [menuOpen, setMenuOpen] = useState(false);
  const press = useRef<{ timer: number; x: number; y: number } | null>(null);

  // Phones: hold a message to open its menu, like most chat apps. Desktop: right-click works too.
  function startPress(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "touch" || selecting || !settled) return;
    const { clientX: x, clientY: y } = event;
    press.current = {
      x,
      y,
      timer: window.setTimeout(() => {
        press.current = null;
        navigator.vibrate?.(12);
        setMenuOpen(true);
      }, LONG_PRESS_MS),
    };
  }
  function movePress(event: ReactPointerEvent<HTMLDivElement>) {
    if (press.current && Math.hypot(event.clientX - press.current.x, event.clientY - press.current.y) > 10) endPress();
  }
  function endPress() {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
  }
  const uploading = message.pending && message.type === "image";
  // Plain text shows its time inside the bubble. Photos, code and deleted messages keep it underneath.
  const inlineMeta = (message.type === "text" || message.type === "image") && !message.deleted && Boolean(message.content || message.type === "image") && !message.failed;
  // Your messages are solid brand blue, theirs white, so the two sides read apart at a glance.
  const bubbleTone = mine
    ? "rounded-br-sm bg-(--primary-solid) text-(--on-primary) shadow-(--shadow-sm) [&_a]:text-(--on-primary) [&_mark]:text-(--text)"
    : "rounded-bl-sm border border-(--line) bg-(--surface) shadow-(--shadow-sm)";
  // The time and ticks inside a blue bubble need a lighter tone to stay readable.
  const metaTone = mine ? "text-(--on-primary)/75 [&_svg]:text-(--on-primary)/60 [&_.tick-read]:text-(--on-primary)" : "text-(--text-subtle)";
  const meta = (
    <>
      {message.pinnedAt && !message.deleted && <Pin aria-label="Pinned" className="text-(--primary-text)" size={11} />}
      {message.starred && !message.deleted && <Star aria-label="Starred" className="fill-current text-(--warning)" size={11} />}
      {message.editedAt && !message.deleted && <span>Edited</span>}
      {formatTime(message.createdAt)}
      {mine && !message.deleted && <Ticks message={message} />}
    </>
  );

  if (message.type === "system") {
    return (
      <p className="mx-auto flex w-fit max-w-[88%] items-start gap-1.5 rounded-xl border border-(--line) bg-(--surface)/90 px-2.5 py-1 text-center text-xs leading-snug font-medium text-(--text-muted) shadow-(--shadow-sm)">
        <Info aria-hidden className="mt-px size-3.5 shrink-0 text-(--primary-text)" />
        <span className="min-w-0 text-left">{message.content}</span>
      </p>
    );
  }

  return (
    <div
      className={cn(
        "group relative flex gap-2.5 rounded-lg px-1 py-0.5 transition-colors duration-500 max-md:select-none max-md:[-webkit-touch-callout:none]",
        mine && "flex-row-reverse",
        selecting && settled && "cursor-pointer hover:bg-(--surface-2)",
        selected && "bg-(--primary-soft)/60 hover:bg-(--primary-soft)/70",
        highlighted && "bg-(--warning-soft)",
      )}
      onClick={selecting && settled ? () => onToggleSelect(message) : undefined}
      onContextMenu={(event) => {
        if (selecting || !settled) return;
        event.preventDefault();
        setMenuOpen(true);
      }}
      onPointerCancel={endPress}
      onPointerDown={startPress}
      onPointerLeave={endPress}
      onPointerMove={movePress}
      onPointerUp={endPress}
    >
      {selecting && (
        <span className={cn("grid size-5 shrink-0 self-center place-items-center rounded-full border-2 transition-colors duration-150", selected ? "border-(--primary-solid) bg-(--primary-solid) text-(--on-primary)" : "border-(--line-strong)", !settled && "invisible")} aria-hidden>
          {selected && <Check size={12} strokeWidth={3} />}
        </span>
      )}
      {!mine && <div className="w-8 shrink-0 max-md:hidden">{!grouped && avatar}</div>}

      <div className={cn("flex max-w-[min(42rem,85%)] min-w-0 flex-col max-md:max-w-[82%]", mine ? "items-end" : "items-start", message.type === "code" && !message.deleted && "w-full", selecting && "pointer-events-none")}>
        {!grouped && !mine && <strong className="mb-0.5 text-[13px] font-semibold max-md:hidden">{name}</strong>}

        {quote && !message.deleted && (
          <button
            className={cn("mb-0.5 grid max-w-full min-w-0 rounded-lg border-l-[3px] border-(--primary-solid) bg-(--surface-2) px-2.5 py-1 text-left transition-colors duration-150 hover:bg-(--surface-3)", mine ? "self-end" : "self-start")}
            onClick={() => onJumpTo(quote.id)}
            title="Show the original message"
            type="button"
          >
            <span className="text-xs font-semibold text-(--primary-text)">{quote.name}</span>
            <span className="truncate text-[13px] text-(--text-muted)">{quote.preview}</span>
          </button>
        )}

        {message.deleted ? (
          <p className="rounded-xl border border-dashed border-(--line-strong) px-3.5 py-2 text-sm text-(--text-subtle) italic">{mine ? "You deleted this message" : "This message was deleted"}</p>
        ) : (
          <>
            {message.type === "image" && message.mediaUrl && (
              <div className={cn("overflow-hidden rounded-xl p-1 max-md:shadow-(--shadow-sm)", bubbleTone, message.failed && "opacity-70")}>
              <button
                aria-label={uploading ? "Photo uploading" : "Open photo"}
                className="relative block overflow-hidden rounded-xl bg-(--surface-2)"
                disabled={!settled}
                onClick={() => onOpenImage(message)}
                type="button"
              >
                <Image alt={message.content || "Shared photo"} className={cn("h-auto max-h-80 w-auto max-w-[min(22rem,65vw)] object-contain transition-[filter] duration-300", uploading && "blur-[1px] brightness-75")} height={320} src={message.mediaUrl} unoptimized={isLocalImage(message.mediaUrl)} width={352} />
                {uploading && (
                  <span className="absolute inset-0 grid place-items-center">
                    <span className="grid place-items-center gap-1.5 rounded-xl bg-black/55 px-3 py-2 text-xs font-semibold text-white">
                      <span className="relative size-9">
                        <svg className="size-9 -rotate-90" viewBox="0 0 36 36" aria-hidden>
                          <circle cx="18" cy="18" fill="none" r="15" stroke="rgb(255 255 255 / 0.25)" strokeWidth="3" />
                          <circle cx="18" cy="18" fill="none" r="15" stroke="white" strokeDasharray={94.25} strokeDashoffset={94.25 * (1 - (message.progress ?? 0) / 100)} strokeLinecap="round" strokeWidth="3" className={cn("transition-[stroke-dashoffset] duration-200", !message.progress && "animate-pulse")} />
                        </svg>
                      </span>
                      {message.progress && message.progress < 100 ? `${message.progress}%` : "Sending"}
                    </span>
                  </span>
                )}
                {!message.content && inlineMeta && (
                  <span className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-1 rounded-full bg-(--overlay) px-1.5 py-0.5 text-[11px] leading-none text-(--on-status) [&_svg]:text-(--on-status)">{meta}</span>
                )}
              </button>
              {message.content && (
                <p className="px-2 pt-1.5 pb-1 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap">
                  {renderText(message.content, searchTerm)}
                  {inlineMeta && <span className={cn("relative top-1.5 float-right ml-2.5 inline-flex items-center gap-1 text-[11px] leading-none select-none", metaTone)}>{meta}</span>}
                </p>
              )}
              </div>
            )}
            {message.type === "code" && <CodeBlock source={message.content} />}
            {message.type === "text" && message.content && (
              <p
                className={cn(
                  "rounded-xl px-3.5 py-2 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap",
                  bubbleTone,
                  grouped && (mine ? "rounded-tr-md" : "rounded-tl-md"),
                  message.failed && "opacity-70",
                  "max-md:shadow-(--shadow-sm)",
                )}
              >
                {messageText(message.content, searchTerm)}
                {inlineMeta && (
                  <span className={cn("relative top-1.5 float-right ml-2.5 inline-flex items-center gap-1 text-[11px] leading-none select-none", metaTone)}>
                    {meta}
                  </span>
                )}
              </p>
            )}
          </>
        )}

        <Reactions canReact={canReact && settled} message={message} onReact={onReact} />

        {(!inlineMeta || message.failed) && (
        <span className="mt-0.5 flex items-center gap-1.5 px-1 text-xs text-(--text-subtle)">
          {!inlineMeta && meta}
          {message.failed && (
            <button className="inline-flex items-center gap-1 font-semibold text-(--primary-text) hover:underline" onClick={() => onRetry(message)} type="button">
              <RotateCw size={11} /> Retry
            </button>
          )}
        </span>
        )}
      </div>

      {settled && !selecting && (
        <div className="flex shrink-0 items-center gap-0.5 self-center opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 max-md:opacity-100">
          <Button aria-label="Reply" className="max-md:hidden" onClick={() => onAction("reply", message)} size="icon-xs" title="Reply" type="button" variant="ghost">
            <Reply size={13} />
          </Button>
          {canReact && (
            <Button aria-label="React with a thumbs up" className="max-md:hidden" onClick={() => onReact(message, message.reactions?.find((item) => item.mine)?.emoji === "👍" ? null : "👍")} size="icon-xs" title="Thumbs up" type="button" variant="ghost">
              <ThumbsUp size={13} />
            </Button>
          )}
          <BubbleMenu canEdit={canEdit} canReact={canReact} message={message} onAction={onAction} onOpenChange={setMenuOpen} onReact={onReact} open={menuOpen} />
        </div>
      )}
    </div>
  );
}

export function TypingRow({ avatar, name }: { avatar: ReactNode; name: string }) {
  return (
    <div className="flex animate-in items-center gap-3 px-2 py-1 duration-200 fade-in" role="status">
      <div className="w-8 shrink-0 max-md:hidden">{avatar}</div>
      <span className="flex items-center gap-2 text-[13px] text-(--text-muted)">
        {name} is typing
        <span className="flex gap-1">
          {[0, 150, 300].map((delay) => (
            <span className="size-1 animate-pulse rounded-full bg-(--text-muted)" key={delay} style={{ animationDelay: `${delay}ms` }} />
          ))}
        </span>
      </span>
    </div>
  );
}
