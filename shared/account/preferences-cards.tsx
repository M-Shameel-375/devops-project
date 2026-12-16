"use client";

import { Check } from "lucide-react";

import { cn } from "@/lib/utils";
import type { AiVisibilityPref } from "@/shared/ai/ai";
import { CHAT_WALLPAPERS, setAiVisibility, setChatWallpaper, useChatPrefs } from "@/shared/chat/chat-prefs";
import { setReduceMotion, useReduceMotion } from "@/shared/platform/display-prefs";
import { Card, CardHeader } from "@/shared/ui/page-parts";
import { ToggleRow } from "./account-fields";

const AI_CHOICES: { value: AiVisibilityPref; label: string }[] = [
  { value: "ask", label: "Ask each time" },
  { value: "private", label: "Only me" },
  { value: "shared", label: "Both of us" },
];

/** Chat settings kept on this device: the background, and who sees @ai answers. */
export function ChatPrefsCard() {
  const prefs = useChatPrefs();

  return (
    <Card>
      <CardHeader description="Saved on this device" title="Chats" />
      <div className="grid gap-5 p-5">
        <div className="grid gap-2">
          <strong className="text-sm font-semibold">Chat background</strong>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Chat background">
            {CHAT_WALLPAPERS.map((wallpaper) => (
              <button
                aria-checked={prefs.wallpaper === wallpaper.id}
                aria-label={wallpaper.label}
                className={cn("relative grid h-14 w-20 place-items-end rounded-xl border-2 p-1.5 text-[11px] font-semibold transition-colors duration-150", wallpaper.className, prefs.wallpaper === wallpaper.id ? "border-(--primary-solid)" : "border-(--line) hover:border-(--line-strong)")}
                key={wallpaper.id}
                onClick={() => setChatWallpaper(wallpaper.id)}
                role="radio"
                type="button"
              >
                {prefs.wallpaper === wallpaper.id && <Check className="absolute top-1.5 right-1.5 rounded-full bg-(--primary-solid) p-0.5 text-(--on-primary)" size={15} />}
                <span className="rounded bg-(--surface)/85 px-1">{wallpaper.label}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-2">
          <span className="grid">
            <strong className="text-sm font-semibold">Who sees @ai answers</strong>
            <small className="text-[13px] text-(--text-muted)">When you ask the AI inside a chat with your partner</small>
          </span>
          <div className="inline-flex w-fit rounded-xl bg-(--surface-2) p-1" role="radiogroup" aria-label="Who sees @ai answers">
            {AI_CHOICES.map((choice) => (
              <button
                aria-checked={prefs.aiVisibility === choice.value}
                className={cn("h-8 rounded-lg px-3 text-[13px] font-semibold transition-colors duration-150", prefs.aiVisibility === choice.value ? "bg-(--surface) text-(--text) shadow-(--shadow-sm)" : "text-(--text-muted) hover:text-(--text)")}
                key={choice.value}
                onClick={() => setAiVisibility(choice.value)}
                role="radio"
                type="button"
              >
                {choice.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

/** Calmer screens for people who find movement distracting or tiring. */
export function MotionCard() {
  const reduce = useReduceMotion();
  return (
    <Card>
      <CardHeader description="Saved on this device" title="Accessibility" />
      <div className="divide-y divide-(--line)">
        <ToggleRow checked={reduce} onChange={setReduceMotion} text="Turn off sliding and fading. Your device setting is followed too." title="Reduce motion" />
      </div>
    </Card>
  );
}
