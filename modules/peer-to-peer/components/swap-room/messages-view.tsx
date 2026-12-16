"use client";

import { Ban, Bell, BellOff, Lock, MessagesSquare, MoreVertical, Pin, PinOff, Search } from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { EmptyState, ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ConversationSummary } from "@/shared/chat/chat";
import { cn } from "@/lib/utils";
import { useChatInbox } from "@/shared/chat/chat-inbox";
import { MAX_PINNED_CHATS, toggleMutedChat, togglePinnedChat, useChatPrefs } from "@/shared/chat/chat-prefs";
import { PersonAvatar } from "@/modules/peer-to-peer/components/people/person-bits";
import { formatTime } from "@/shared/chat/chat-parts";
import { useImmersiveOnPhones } from "@/shared/platform/shell-chrome";
import { ChatThread, prefetchThread } from "./chat-thread";

function listTime(value: string) {
  const date = new Date(value);
  if (date.toDateString() === new Date().toDateString()) return formatTime(value);
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(date);
}

const FILTERS = ["All", "Unread", "Active", "Closed"] as const;
type Filter = (typeof FILTERS)[number];

/** Pin or mute a chat. Both are kept on this device. */
function ItemMenu({ item, pinned, muted }: { item: ConversationSummary; pinned: boolean; muted: boolean }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => !rootRef.current?.contains(event.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const actions = [
    {
      label: pinned ? "Unpin chat" : "Pin to top",
      icon: pinned ? PinOff : Pin,
      run: () => {
        const now = togglePinnedChat(item.id);
        if (!now && !pinned) toast.error(`You can pin up to ${MAX_PINNED_CHATS} chats.`);
      },
    },
    { label: muted ? "Unmute" : "Mute notifications", icon: muted ? Bell : BellOff, run: () => void toggleMutedChat(item.id) },
  ];

  return (
    <div className="relative" ref={rootRef}>
      <button
        aria-expanded={open}
        aria-label={`Options for ${item.person.name}`}
        className="grid size-7 place-items-center rounded-md text-(--text-subtle) opacity-0 transition duration-150 group-focus-within/item:opacity-100 group-hover/item:opacity-100 hover:bg-(--surface-3) hover:text-(--text) aria-expanded:opacity-100 max-md:opacity-100"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <MoreVertical size={15} />
      </button>
      {open && (
        <div className="absolute top-full right-0 z-30 mt-1 grid w-48 animate-in gap-0.5 rounded-lg border border-(--line) bg-(--surface) p-1 shadow-(--shadow-lg) duration-100 fade-in zoom-in-95" role="menu">
          {actions.map(({ label, icon: Icon, run }) => (
            <button
              className="flex h-8 items-center gap-2.5 rounded-md px-2.5 text-left text-[13px] font-medium transition-colors duration-150 hover:bg-(--surface-2)"
              key={label}
              onClick={() => {
                setOpen(false);
                run();
              }}
              role="menuitem"
              type="button"
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ConversationItem({ item, active, pinned, muted, draft, onSelect }: { item: ConversationSummary; active: boolean; pinned: boolean; muted: boolean; draft: string; onSelect: () => void }) {
  const closed = item.state !== "open";
  const preview = item.lastMessage
    ? `${item.lastMessage.mine ? "You: " : ""}${item.lastMessage.preview}`
    : item.youTeach && item.youLearn ? `${item.youTeach} ⇄ ${item.youLearn}` : "No messages yet";

  return (
    <li className="group/item relative">
      <button
        aria-current={active ? "true" : undefined}
        className={cn("relative flex w-full items-center gap-3 rounded-lg p-2.5 pr-9 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--primary-solid)", !active && "hover:bg-(--surface-2)")}
        onClick={onSelect}
        // Starts loading the chat while the pointer is on its way to clicking it.
        onFocus={() => prefetchThread(item.id)}
        onPointerEnter={() => prefetchThread(item.id)}
        type="button"
      >
        {active && <motion.span className="absolute inset-0 rounded-lg bg-(--primary-soft)" layoutId="conversation-active" transition={{ type: "spring", stiffness: 420, damping: 38 }} />}
        <span className="relative"><PersonAvatar person={item.person} /></span>
        <span className="relative grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-0.5">
          <span className="flex items-baseline justify-between gap-2">
            <strong className="truncate text-sm font-semibold">{item.person.name}</strong>
            {item.lastMessage && <small className={cn("shrink-0 text-xs", item.unread && !muted ? "font-semibold text-(--primary-text)" : "text-(--text-subtle)")}>{listTime(item.lastMessage.at)}</small>}
          </span>
          <span className="flex items-center gap-1.5">
            {closed && (item.state.startsWith("blocked") ? <Ban className="shrink-0 text-(--text-subtle)" size={12} /> : <Lock className="shrink-0 text-(--text-subtle)" size={12} />)}
            {draft && !active ? (
              <span className="truncate text-[13px] text-(--text-muted)"><span className="font-semibold text-(--danger)">Draft:</span> {draft}</span>
            ) : (
              <span className={cn("truncate text-[13px]", item.unread ? "font-semibold text-(--text)" : "text-(--text-muted)")}>{preview}</span>
            )}
            <span className="ml-auto flex shrink-0 items-center gap-1 pl-1">
              {muted && <BellOff aria-label="Muted" className="text-(--text-subtle)" size={12} />}
              {pinned && <Pin aria-label="Pinned" className="text-(--text-subtle)" size={12} />}
              {item.unread > 0 && (
                <span className={cn("grid h-4.5 min-w-4.5 place-items-center rounded-full px-1 text-[11px] font-semibold", muted ? "bg-(--surface-3) text-(--text-muted)" : "bg-(--primary-solid) text-(--on-primary)")}>
                  {item.unread > 99 ? "99+" : item.unread}<span className="sr-only"> unread</span>
                </span>
              )}
            </span>
          </span>
        </span>
      </button>
      <span className="absolute top-1/2 right-1.5 -translate-y-1/2">
        <ItemMenu item={item} muted={muted} pinned={pinned} />
      </span>
    </li>
  );
}

export function MessagesView() {
  const { conversations: data, error, reload, markRead, setOpenConversation } = useChatInbox();
  // The open chat lives in the address (?room=), so the phone's back button closes it
  // and returns to the list, instead of leaving Messages.
  const params = useSearchParams();
  const selectedId = params.get("room");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const prefs = useChatPrefs();

  const selected = data?.find((item) => item.id === selectedId) ?? null;
  // On phones an open chat takes the whole screen, like a messaging app.
  useImmersiveOnPhones(Boolean(selected));

  const visible = useMemo(() => {
    const search = query.trim().toLowerCase();
    const shown = (data ?? []).filter((item) => {
      if (search && !`${item.person.name} ${item.youTeach ?? ""} ${item.youLearn ?? ""}`.toLowerCase().includes(search)) return false;
      if (filter === "Unread") return item.unread > 0;
      if (filter === "Active") return item.state === "open";
      if (filter === "Closed") return item.state !== "open";
      return true;
    });
    // Pinned chats stay on top, in the order you pinned them.
    const rank = (id: string) => {
      const index = prefs.pinned.indexOf(id);
      return index === -1 ? Infinity : index;
    };
    return shown.map((item, index) => ({ item, index })).sort((a, b) => rank(a.item.id) - rank(b.item.id) || a.index - b.index).map(({ item }) => item);
  }, [data, query, filter, prefs.pinned]);
  const unreadCount = (data ?? []).filter((item) => item.unread > 0).length;

  // New messages in the open chat don't count as unread.
  useEffect(() => {
    setOpenConversation(selectedId);
    return () => setOpenConversation(null);
  }, [selectedId, setOpenConversation]);

  function select(id: string | null) {
    if (id === selectedId) return;
    // Only our own marker goes in: Next adds its internals itself. Passing Next's state back
    // makes it think the change is its own, and the open chat wouldn't update.
    const fromList = Boolean((window.history.state as { svChat?: boolean } | null)?.svChat);
    if (!id) {
      // Opened from the list: step back to it. Opened from a link: swap the address to the list.
      if (fromList) window.history.back();
      else window.history.replaceState({}, "", "/messages");
      return;
    }
    // Opening a chat from the list adds a step to go back to; switching chats doesn't.
    if (selectedId) window.history.replaceState({ svChat: fromList }, "", `/messages?room=${id}`);
    else window.history.pushState({ svChat: true }, "", `/messages?room=${id}`);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn(
          "grid grid-cols-[minmax(0,1fr)] md:h-[calc(100dvh-4rem)] md:grid-cols-[19rem_minmax(0,1fr)]",
          // Phones: an open chat fills the screen; the list leaves room for the top bar and the tab bar.
          selected ? "h-dvh" : "h-[calc(100dvh-8.25rem-env(safe-area-inset-bottom))] sm:h-[calc(100dvh-8.75rem-env(safe-area-inset-bottom))]",
        )}
      >
        <aside className={cn("min-h-0 min-w-0 flex-col border-(--line) bg-(--surface) md:border-r", selected ? "hidden md:flex" : "flex")}>
          <header className="shrink-0 border-b border-(--line) p-3">
            <h1 className="mb-3 px-1 font-heading text-lg font-semibold max-md:sr-only">Your chats</h1>
            <span className="relative block">
              <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
              <Input aria-label="Search conversations" className="h-9 pl-9" onChange={(event) => setQuery(event.target.value)} placeholder="Search people or skills" type="search" value={query} />
            </span>
            <div aria-label="Filter conversations" className="mt-2.5 flex gap-1.5 overflow-x-auto" role="group">
              {FILTERS.map((name) => (
                <button
                  aria-pressed={filter === name}
                  className={cn("inline-flex h-7 shrink-0 items-center gap-1 rounded-full border px-3 text-[13px] font-semibold transition-colors duration-150", filter === name ? "border-transparent bg-(--primary-solid) text-(--on-primary)" : "border-(--line) text-(--text-muted) hover:bg-(--surface-2) hover:text-(--text)")}
                  key={name}
                  onClick={() => setFilter(name)}
                  type="button"
                >
                  {name}
                  {name === "Unread" && unreadCount > 0 && <span className="tabular-nums">{unreadCount}</span>}
                </button>
              ))}
            </div>
          </header>

          {error && <ErrorNote message={error} />}
          {!data && !error && <RowsSkeleton label="Loading conversations" rows={4} />}

          <ul className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] content-start gap-0.5 overflow-x-hidden overflow-y-auto p-2">
            {visible.map((item) => (
              <ConversationItem active={item.id === selectedId} draft={prefs.drafts[item.id] ?? ""} item={item} key={item.id} muted={prefs.muted.includes(item.id)} onSelect={() => select(item.id)} pinned={prefs.pinned.includes(item.id)} />
            ))}
            {data && data.length > 0 && visible.length === 0 && <li className="p-4 text-center text-[13px] text-(--text-muted)">{filter === "Unread" && !query ? "You're all caught up." : "No conversations match."}</li>}
          </ul>

          {data && data.length === 0 && (
            <div className="grid flex-1 place-items-center p-4">
              <div className="grid justify-items-center gap-3 text-center">
                <EmptyState icon={MessagesSquare} text="A chat opens here when a swap request is accepted, by you or by them." title="No conversations yet" />
                <Button asChild size="sm"><Link href="/matches">Find matches</Link></Button>
              </div>
            </div>
          )}
        </aside>

        <div className={cn("min-h-0 min-w-0", selected ? "block" : "hidden md:block")}>
          {selected ? (
            <div className="h-full animate-in duration-200 fade-in" key={selected.id}>
              <ChatThread onBack={() => select(null)} onChanged={reload} onRead={markRead} summary={selected} />
            </div>
          ) : (
            <div className="grid h-full place-items-center p-4">
              <EmptyState
                icon={MessagesSquare}
                text={data && selectedId ? "This conversation isn't available. It may belong to another account." : "Choose a conversation to keep learning together."}
                title={data && selectedId ? "Conversation not found" : "No chat open"}
              />
            </div>
          )}
        </div>
      </div>
    </MotionConfig>
  );
}
