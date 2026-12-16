"use client";

import { Copy, Sparkles } from "lucide-react";
import { type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { AI_TAG, isAiPrompt } from "@/shared/ai/ai";

const LINK = /(https?:\/\/[^\s<]+)/gi;

export function formatTime(value: string) {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

export function dayLabel(value: string) {
  const date = new Date(value);
  const yesterday = new Date(Date.now() - 86_400_000);

  if (date.toDateString() === new Date().toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: date.getFullYear() === new Date().getFullYear() ? undefined : "numeric" }).format(date);
}

/** Turns web addresses into links that open safely in a new tab. */
export function renderText(text: string, term?: string): ReactNode[] {
  return text.split(LINK).flatMap((part, index) =>
    /^https?:\/\//i.test(part) ? (
      <a className="font-medium break-all text-(--primary-text) underline underline-offset-2" href={part} key={index} rel="noopener noreferrer nofollow ugc" target="_blank">
        {part}
      </a>
    ) : (
      marked(part, term, String(index))
    ),
  );
}

/** The @ai tag drawn as a small chip, so everyone can see the message is a question for the AI. */
export function AiTagChip() {
  return (
    <span className="mr-1.5 inline-flex translate-y-[-1px] items-center gap-0.5 rounded-md bg-(--primary-soft) px-1.5 py-px align-middle text-xs font-semibold text-(--on-primary-soft)" title="A question for Skill-Verse AI">
      <Sparkles size={11} /> @ai
    </span>
  );
}

/** Message text, with a leading @ai shown as the AI chip. */
export function messageText(text: string, term?: string): ReactNode {
  if (!isAiPrompt(text)) return renderText(text, term);
  return (
    <>
      <AiTagChip />
      {renderText(text.replace(AI_TAG, ""), term)}
    </>
  );
}

/** Marks the search term inside a piece of text. */
export function marked(text: string, term: string | undefined, keyPrefix: string): ReactNode[] {
  const needle = term?.trim();
  if (!needle) return [text];
  const lower = needle.toLowerCase();
  const pattern = new RegExp(`(${needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
  return text.split(pattern).map((part, index) =>
    part.toLowerCase() === lower ? (
      <mark className="rounded-sm bg-(--warning-soft) px-0.5 text-(--text)" key={`${keyPrefix}-${index}`}>{part}</mark>
    ) : (
      part
    ),
  );
}

export function CodeBlock({ source }: { source: string }) {
  return (
    <div className="w-full max-w-2xl overflow-hidden rounded-lg border border-(--line) bg-(--surface-2)">
      <div className="flex items-center justify-between border-b border-(--line) px-3 py-1">
        <span className="text-xs font-semibold text-(--text-muted)">Code</span>
        <Button aria-label="Copy code" onClick={() => void copyText(source, "Code copied.")} size="icon-xs" type="button" variant="ghost">
          <Copy size={13} />
        </Button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[13px] leading-relaxed"><code>{source}</code></pre>
    </div>
  );
}

export async function copyText(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(done);
  } catch {
    toast.error("Your browser blocked copying.");
  }
}
