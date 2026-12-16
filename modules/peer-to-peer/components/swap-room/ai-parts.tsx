"use client";

import { Copy, EyeOff, Lock, MessageCircleQuestion, Share2, Sparkles, Trash2, Users } from "lucide-react";
import { useState } from "react";

import { Modal } from "@/components/app-ui/modal";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AiVisibility, AiVisibilityPref } from "@/shared/ai/ai";
import { AiText } from "@/shared/ai/ai-text";
import { AiTagChip, copyText, formatTime } from "@/shared/chat/chat-parts";

/** The AI's avatar, so its messages never look like either person's. */
export function AiAvatar({ size = 28 }: { size?: number }) {
  return (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-full bg-(--primary-solid) text-(--on-primary) shadow-(--shadow-sm)" style={{ height: size, width: size }}>
      <Sparkles size={Math.round(size * 0.5)} />
    </span>
  );
}

function ScopeTag({ scope }: { scope: AiVisibility }) {
  return scope === "private" ? (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-(--text-muted)" title="Your partner can't see this"><Lock size={11} /> Only you</span>
  ) : (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-(--text-muted)" title="Both of you can see this"><Users size={11} /> Both of you</span>
  );
}

/** An AI answer in the chat: left side, AI avatar and a tinted bubble. */
export function AiAnswerBubble({ content, scope, askedBy, createdAt, highlighted, prompt, onDelete, onShare, shared }: {
  content: string;
  scope: AiVisibility;
  askedBy: string;
  createdAt: string;
  highlighted?: boolean;
  /** Shown when the question isn't right above, for example a private answer shared later. */
  prompt?: string | null;
  onDelete?: () => void;
  onShare?: () => void;
  shared?: boolean;
}) {
  return (
    <div className="flex items-start gap-2 pr-6 sm:pr-16">
      <AiAvatar />
      <article className={cn("group min-w-0 max-w-[min(38rem,100%)] rounded-xl rounded-tl-md border border-(--primary-soft-line) bg-(--primary-soft) px-3.5 py-2.5 shadow-(--shadow-sm) transition-shadow duration-300", highlighted && "ring-2 ring-(--primary-solid)")}>
        <header className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <strong className="text-[13px] font-semibold text-(--on-primary-soft)">Skill-Verse AI</strong>
          <ScopeTag scope={scope} />
          <span className="text-[11px] text-(--text-subtle)">· for {askedBy}</span>
        </header>
        {prompt && <p className="mb-1.5 border-l-2 border-(--primary-solid) pl-2 text-[13px] text-(--text-muted) italic wrap-break-word">{prompt}</p>}
        <AiText className="text-(--text)" text={content} />
        <footer className="mt-1.5 flex items-center gap-0.5">
          <time className="mr-auto text-[11px] text-(--text-subtle)" dateTime={createdAt}>{formatTime(createdAt)}</time>
          {onShare && !shared && (
            <Button className="h-7 px-2 text-xs" onClick={onShare} size="xs" title="Post this answer in the chat for both of you" type="button" variant="ghost"><Share2 size={12} /> Share</Button>
          )}
          {shared && <span className="px-1.5 text-[11px] font-semibold text-(--success)">Shared</span>}
          <Button aria-label="Copy the answer" onClick={() => void copyText(content, "Answer copied.")} size="icon-xs" type="button" variant="ghost"><Copy size={13} /></Button>
          {onDelete && <Button aria-label="Delete the answer" onClick={onDelete} size="icon-xs" type="button" variant="ghost"><Trash2 size={13} /></Button>}
        </footer>
      </article>
    </div>
  );
}

/** Your private @ai question. It sits on your side like your messages, marked as only for you. */
export function AiPrivateQuestion({ question, createdAt, pending, highlighted }: { question: string; createdAt: string; pending?: boolean; highlighted?: boolean }) {
  return (
    <div className="flex justify-end pl-10 sm:pl-20">
      <div className={cn("max-w-[min(34rem,100%)] rounded-xl rounded-tr-md border border-dashed border-(--primary-soft-line) bg-(--surface) px-3.5 py-2 text-sm leading-relaxed shadow-(--shadow-sm) wrap-anywhere whitespace-pre-wrap", highlighted && "ring-2 ring-(--primary-solid)", pending && "opacity-80")}>
        <AiTagChip />
        {question}
        <span className="mt-1 flex items-center justify-end gap-2 text-[11px] text-(--text-subtle)">
          <span className="inline-flex items-center gap-1"><EyeOff size={11} /> Only you</span>
          {formatTime(createdAt)}
        </span>
      </div>
    </div>
  );
}

export function AiThinkingRow({ label = "Skill-Verse AI is thinking" }: { label?: string }) {
  return (
    <div aria-live="polite" className="flex items-center gap-2 py-1">
      <AiAvatar size={24} />
      <span className="inline-flex items-center gap-2 rounded-xl rounded-tl-md border border-(--primary-soft-line) bg-(--primary-soft) px-3 py-1.5 text-[13px] font-medium text-(--on-primary-soft)">
        {label}
        <span className="inline-flex gap-0.5">
          {[0, 1, 2].map((dot) => <span className="size-1.5 animate-bounce rounded-full bg-current" key={dot} style={{ animationDelay: `${dot * 120}ms` }} />)}
        </span>
      </span>
    </div>
  );
}

const CHOICES: { value: AiVisibility; title: string; text: (partner: string) => string; icon: typeof Lock }[] = [
  { value: "private", title: "Only me", text: (partner) => `${partner} won't see your question or the answer.`, icon: Lock },
  { value: "shared", title: "Both of us", text: (partner) => `Your question and the answer go into the chat for ${partner} too.`, icon: Users },
];

/** Asked the first time you use @ai, and every time if you choose "Ask each time". */
export function AiVisibilityDialog({ open, partner, sharedAllowed, onChoose, onClose }: { open: boolean; partner: string; sharedAllowed: boolean; onChoose: (visibility: AiVisibility, remember: boolean) => void; onClose: () => void }) {
  const [remember, setRemember] = useState(true);
  return (
    <Modal description="Choose who can see this AI answer. You can change this later from the ⋯ menu." onClose={onClose} open={open} title="Who should see the AI's answer?">
      <div className="grid gap-2">
        {CHOICES.map(({ value, title, text, icon: Icon }) => {
          const disabled = value === "shared" && !sharedAllowed;
          return (
            <button
              className="flex items-start gap-3 rounded-xl border-2 border-(--line) p-3 text-left transition-colors duration-150 hover:border-(--primary-solid) focus-visible:outline-2 focus-visible:outline-(--primary-solid) disabled:cursor-not-allowed disabled:opacity-50"
              disabled={disabled}
              key={value}
              onClick={() => onChoose(value, remember)}
              type="button"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)"><Icon size={16} /></span>
              <span className="grid">
                <strong className="text-sm">{title}</strong>
                <small className="text-[13px] text-(--text-muted)">{disabled ? "This chat is closed, so answers can only be private." : text(partner)}</small>
              </span>
            </button>
          );
        })}
        <label className="mt-1 flex items-center gap-2 text-[13px] text-(--text-muted)">
          <input checked={remember} className="accent-(--primary-solid)" onChange={(event) => setRemember(event.target.checked)} type="checkbox" />
          Remember my choice for next time
        </label>
      </div>
    </Modal>
  );
}

const SETTINGS: { value: AiVisibilityPref; title: string; text: string }[] = [
  { value: "ask", title: "Ask each time", text: "Choose before every @ai question." },
  { value: "private", title: "Only me", text: "Questions and answers stay private to you." },
  { value: "shared", title: "Both of us", text: "Questions and answers go into the chat for both of you." },
];

/** The ⋯ menu setting for @ai answers. */
export function AiVisibilitySettings({ value, onChange }: { value: AiVisibilityPref; onChange: (value: AiVisibilityPref) => void }) {
  return (
    <div aria-label="Who sees @ai answers" className="grid gap-2" role="radiogroup">
      {SETTINGS.map((option) => (
        <button
          aria-checked={value === option.value}
          className={cn("flex items-start gap-3 rounded-xl border-2 p-3 text-left transition-colors duration-150", value === option.value ? "border-(--primary-solid) bg-(--primary-soft)" : "border-(--line) hover:border-(--line-strong)")}
          key={option.value}
          onClick={() => onChange(option.value)}
          role="radio"
          type="button"
        >
          <MessageCircleQuestion className="mt-0.5 shrink-0 text-(--primary-text)" size={16} />
          <span className="grid">
            <strong className="text-sm">{option.title}</strong>
            <small className="text-[13px] text-(--text-muted)">{option.text}</small>
          </span>
        </button>
      ))}
      <p className="text-xs text-(--text-subtle)">Type @ai at the start of a message, or tap Ask AI under the message box. Saved on this device.</p>
    </div>
  );
}
