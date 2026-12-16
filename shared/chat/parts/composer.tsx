"use client";

import { CalendarPlus, Camera, Check, Code2, ImagePlus, Pencil, Plus, Reply, Send, Sparkles, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { CHAT_IMAGE_TYPES, MAX_CHAT_IMAGE_BYTES, MAX_MESSAGE_LENGTH } from "@/shared/chat/chat";
import { readDraft, saveDraft } from "@/shared/chat/chat-prefs";
import { AI_TAG, isAiPrompt } from "@/shared/ai/ai";
import { cn } from "@/lib/utils";
import type { Draft, QuoteInfo } from "./message-types";

export function ToolButton({ icon: Icon, label, active, disabled, badge, onClick }: { icon: typeof Code2; label: string; active?: boolean; disabled?: boolean; badge?: string; onClick?: () => void }) {
  return (
    <button
      aria-pressed={active}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[13px] font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-(--primary-solid) disabled:cursor-not-allowed disabled:opacity-60",
        active ? "bg-(--primary-soft) text-(--on-primary-soft)" : "text-(--text-muted) enabled:hover:bg-(--surface-2) enabled:hover:text-(--text)",
      )}
      disabled={disabled}
      onClick={onClick}
      title={label}
      type="button"
    >
      <Icon size={15} />
      <span className="hidden sm:inline">{label}</span>
      {badge && <span className="rounded bg-(--surface-3) px-1 py-px text-[10px] leading-none font-semibold">{badge}</span>}
    </button>
  );
}

interface ComposerProps {
  name: string;
  onSend: (draft: Draft) => void;
  onTyping: () => void;
  onSchedule?: () => void;
  /** The message you're replying to. */
  reply: QuoteInfo | null;
  onCancelReply: () => void;
  /** The message you're editing. Give the composer a new key when this changes. */
  editing: { id: string; content: string } | null;
  onSaveEdit: (content: string) => void;
  onCancelEdit: () => void;
  /** Keeps unsent text for this chat, so it's still there when you come back. */
  draftKey?: string;
  /** Turns on @ai. The hint says who will see the answer. */
  ai?: { enabled: boolean; hint: string };
}

export function Composer({ name, onSend, onTyping, onSchedule, reply, onCancelReply, editing, onSaveEdit, onCancelEdit, draftKey, ai }: ComposerProps) {
  const [text, setText] = useState(() => editing?.content ?? (draftKey && typeof window !== "undefined" ? readDraft(draftKey) : ""));
  const [isCode, setIsCode] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const previewRef = useRef<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const mirrorRef = useRef<HTMLDivElement>(null);
  const asksAi = Boolean(ai?.enabled) && !editing && !file && !isCode && isAiPrompt(text);
  const aiTag = asksAi ? (text.match(AI_TAG)?.[0] ?? "").trimEnd() : "";
  const canSend = editing ? Boolean(text.trim()) && text.trim() !== editing.content : Boolean(text.trim() || file);

  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
  }, []);

  // Replying or editing puts the cursor in the box.
  useEffect(() => {
    if (reply || editing) textRef.current?.focus();
  }, [reply, editing]);

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;

    if (!CHAT_IMAGE_TYPES.includes(chosen.type)) return void toast.error("Choose a PNG, JPG, WebP or GIF image.");
    if (chosen.size > MAX_CHAT_IMAGE_BYTES) return void toast.error("Images can be up to 5 MB.");

    clearFile();
    previewRef.current = URL.createObjectURL(chosen);
    setIsCode(false);
    setFile(chosen);
    setPreview(previewRef.current);
    textRef.current?.focus();
  }

  function clearFile() {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setFile(null);
    setPreview(null);
  }

  function submit() {
    if (!canSend) return;

    if (editing) {
      onSaveEdit(text.trim());
      return;
    }

    const replyToId = reply?.id;
    onSend(file ? { type: "image", content: text.trim(), file, replyToId } : { type: isCode ? "code" : "text", content: isCode ? text : text.trim(), replyToId });
    setText("");
    if (draftKey) saveDraft(draftKey, "");
    clearFile();
    setIsCode(false);
    textRef.current?.focus();
  }

  /** Puts @ai at the start of the message, so it goes to the AI. */
  function askAi() {
    const next = isAiPrompt(text) ? text : `@ai ${text.trimStart()}`;
    setText(next);
    setIsCode(false);
    if (draftKey) saveDraft(draftKey, next);
    window.requestAnimationFrame(() => {
      const box = textRef.current;
      if (!box) return;
      box.focus();
      box.setSelectionRange(next.length, next.length);
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape" && (editing || reply)) {
      event.preventDefault();
      if (editing) onCancelEdit();
      else onCancelReply();
      return;
    }
    // In code mode Enter adds a line, so code keeps its shape. Ctrl or Cmd + Enter sends.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && (!isCode || event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      submit();
    }
  }

  const banner = editing ? { icon: Pencil, title: "Editing message", text: editing.content, cancel: onCancelEdit } : reply ? { icon: Reply, title: `Replying to ${reply.name}`, text: reply.preview, cancel: onCancelReply } : null;

  return (
    <form className="shrink-0 border-t border-(--line) bg-(--surface) px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:px-4 sm:pb-2.5" onSubmit={handleSubmit}>
      {banner && (
        <div className="mb-2 flex animate-in items-center gap-2.5 rounded-lg border-l-[3px] border-(--primary-solid) bg-(--surface-2) py-1.5 pr-1 pl-2.5 duration-200 fade-in slide-in-from-bottom-1">
          <banner.icon className="shrink-0 text-(--primary-text)" size={15} />
          <span className="grid min-w-0 flex-1">
            <strong className="text-xs font-semibold text-(--primary-text)">{banner.title}</strong>
            <span className="truncate text-[13px] text-(--text-muted)">{banner.text}</span>
          </span>
          <Button aria-label={editing ? "Stop editing" : "Cancel reply"} onClick={banner.cancel} size="icon-xs" type="button" variant="ghost">
            <X size={14} />
          </Button>
        </div>
      )}

      {file && preview && (
        <div className="mb-2 flex animate-in items-center gap-2 duration-200 fade-in">
          <span className="relative size-14 overflow-hidden rounded-lg border border-(--line)">
            <Image alt="Selected photo" className="object-cover" fill sizes="56px" src={preview} unoptimized />
          </span>
          <span className="grid min-w-0 text-xs">
            <strong className="truncate font-semibold">{file.name}</strong>
            <span className="text-(--text-muted)">{(file.size / 1024 / 1024).toFixed(1)} MB · add a caption if you like</span>
          </span>
          <Button aria-label="Remove photo" onClick={clearFile} size="icon-sm" type="button" variant="ghost">
            <X size={15} />
          </Button>
        </div>
      )}

      {asksAi && (
        <div className="mb-1.5 flex animate-in items-center gap-2 rounded-lg bg-(--primary-soft) px-2.5 py-1.5 text-[13px] text-(--on-primary-soft) duration-200 fade-in slide-in-from-bottom-1" role="status">
          <Sparkles className="shrink-0" size={14} />
          <span className="min-w-0 flex-1"><strong className="font-semibold">Skill-Verse AI</strong> will answer this · {ai?.hint}</span>
        </div>
      )}

      <div className={cn("flex items-end gap-1.5 rounded-xl border border-(--line-strong) bg-(--surface) p-1.5 shadow-(--shadow-sm) transition duration-150 focus-within:border-(--primary-solid) focus-within:ring-4 focus-within:ring-(--glow) max-md:gap-1 max-md:rounded-xl max-md:bg-(--surface-2) max-md:focus-within:ring-0", asksAi && "border-(--primary-solid)")}>
        {!editing && (
          <Button aria-expanded={toolsOpen} aria-label={toolsOpen ? "Hide tools" : "More tools"} className="rounded-full md:hidden" onClick={() => setToolsOpen((value) => !value)} size="icon-sm" type="button" variant="ghost">
            <Plus className={cn("transition-transform duration-200", toolsOpen && "rotate-45")} size={20} />
          </Button>
        )}
        <div className="relative grid min-w-0 flex-1">
        {/* A highlight behind a leading @ai. It copies the text of the box, so it sits exactly under the letters. */}
        {asksAi && (
          <div aria-hidden className="pointer-events-none col-start-1 row-start-1 max-h-40 overflow-hidden px-2 py-1.5 text-sm wrap-break-word whitespace-pre-wrap text-transparent" ref={mirrorRef}>
            <mark className="rounded bg-(--primary-soft) text-transparent shadow-[0_0_0_2px_var(--primary-soft)]">{aiTag}</mark>
            {text.slice(aiTag.length)}
          </div>
        )}
        <textarea
          aria-label={editing ? "Edit your message" : `Message ${name}`}
          className={cn("relative col-start-1 row-start-1 max-h-40 min-h-8 resize-none bg-transparent px-2 py-1.5 text-sm [field-sizing:content] outline-none placeholder:truncate placeholder:text-(--text-subtle)", isCode && "font-mono text-[13px]")}
          onScroll={(event) => {
            if (mirrorRef.current) mirrorRef.current.scrollTop = event.currentTarget.scrollTop;
          }}
          maxLength={MAX_MESSAGE_LENGTH}
          onChange={(event) => {
            setText(event.target.value);
            if (!editing) {
              onTyping();
              if (draftKey) saveDraft(draftKey, event.target.value);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={file ? "Add a caption" : isCode ? "Paste or write code. Ctrl + Enter sends." : ai?.enabled ? "Type a message, or @ai" : `Message ${name}`}
          ref={textRef}
          rows={1}
          value={text}
        />
        </div>
        {!editing && !file && !text.trim() && (
          <Button aria-label="Send a photo" className="rounded-full md:hidden" onClick={() => fileRef.current?.click()} size="icon-sm" type="button" variant="ghost">
            <Camera size={19} />
          </Button>
        )}
        <Button aria-label={editing ? "Save edit" : asksAi ? "Ask Skill-Verse AI" : "Send message"} className="rounded-full" disabled={!canSend} size="icon-sm" type="submit">
          {editing ? <Check size={15} /> : asksAi ? <Sparkles size={15} /> : <Send size={15} />}
        </Button>
      </div>

      {!editing && (
        <div className={cn("mt-1.5 flex flex-wrap items-center gap-0.5", !toolsOpen && "max-md:hidden")}>
          <input accept={CHAT_IMAGE_TYPES.join(",")} className="sr-only" onChange={handleFile} ref={fileRef} tabIndex={-1} type="file" />
          <ToolButton icon={ImagePlus} label="Photo" onClick={() => fileRef.current?.click()} />
          <ToolButton active={isCode} disabled={Boolean(file)} icon={Code2} label="Code" onClick={() => setIsCode((value) => !value)} />
          {onSchedule && <ToolButton icon={CalendarPlus} label="Session" onClick={onSchedule} />}
          {ai && <ToolButton active={asksAi} disabled={!ai.enabled || Boolean(file)} icon={Sparkles} label="Ask AI" onClick={askAi} />}
          <span className="ml-auto hidden text-xs text-(--text-subtle) sm:inline">{text.length > MAX_MESSAGE_LENGTH - 200 ? `${MAX_MESSAGE_LENGTH - text.length} characters left` : "Enter to send, Shift + Enter for a new line"}</span>
        </div>
      )}
    </form>
  );
}
