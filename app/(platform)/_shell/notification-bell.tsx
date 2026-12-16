"use client";

import { Bell, BellOff, Clock } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { formatDateTime } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { cn } from "@/lib/utils";

interface UserNotification {
  id: string;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}

export function NotificationBell() {
  const load = useCallback(() => appFetch<UserNotification[]>("/api/me/notifications"), []);
  const { data, setData } = useApiData(load, "/api/me/notifications");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const items = data ?? [];
  const unread = items.filter((item) => !item.read).length;

  useEffect(() => {
    if (!open) return;

    function handleClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handleClick);
    window.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("mousedown", handleClick);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  function markRead(id?: string) {
    setData((current) => (current ?? []).map((item) => (!id || item.id === id ? { ...item, read: true } : item)));
    void appFetch("/api/me/notifications", { method: "PATCH", body: { id } }).catch(() => undefined);
  }

  return (
    <div className="sm:relative" ref={rootRef}>
      <Button
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        className="relative"
        onClick={() => setOpen((value) => !value)}
        size="icon"
        title="Notifications"
        type="button"
        variant="ghost"
      >
        <Bell size={17} />
        {unread > 0 && (
          <span className="absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-(--primary-solid) px-1 text-[10px] leading-none font-semibold text-(--on-primary)">
            {unread}
          </span>
        )}
      </Button>

      <AnimatePresence>
        {open && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            aria-label="Notifications"
            className="absolute top-[calc(100%+6px)] right-4 left-4 z-40 rounded-xl border border-(--line) bg-(--surface) shadow-(--shadow-lg) sm:right-0 sm:left-auto sm:w-96"
            exit={{ opacity: 0, y: -4 }}
            initial={{ opacity: 0, y: -4 }}
            role="dialog"
            transition={{ duration: 0.16 }}
          >
            <header className="flex items-center justify-between gap-3 border-b border-(--line) px-4 py-3">
              <strong className="font-heading text-base font-semibold">Notifications</strong>
              {unread > 0 && (
                <button className="rounded-md text-[13px] font-semibold text-(--primary-text) hover:underline" onClick={() => markRead()} type="button">
                  Mark all as read
                </button>
              )}
            </header>

            {items.length === 0 ? (
              <div className="grid justify-items-center gap-1 px-4 py-10 text-center">
                <BellOff className="mb-1 text-(--text-subtle)" size={20} />
                <strong className="text-sm font-semibold">Nothing yet</strong>
                <p className="text-[13px] text-(--text-muted)">Swap requests and updates will appear here.</p>
              </div>
            ) : (
              <ul className="grid max-h-96 gap-0.5 overflow-y-auto p-1.5">
                {items.map((item) => {
                  const content = (
                    <>
                      <span className="grid min-w-0 flex-1 gap-1">
                        <strong className={cn("text-sm leading-snug text-(--text)", item.read ? "font-medium" : "font-semibold")}>{item.title}</strong>
                        <span className="text-[13px] leading-snug text-(--text-muted)">{item.body}</span>
                        <small className="mt-0.5 inline-flex w-fit items-center gap-1 rounded-md bg-(--surface-2) px-1.5 py-0.5 text-[11px] font-medium text-(--text-subtle) tabular-nums">
                          <Clock aria-hidden size={11} />
                          {formatDateTime(item.createdAt)}
                        </small>
                      </span>
                      {!item.read && <span aria-label="Unread" className="mt-1.5 size-2 shrink-0 rounded-full bg-(--primary-solid)" />}
                    </>
                  );
                  const className = "flex w-full items-start gap-3 rounded-lg p-2.5 text-left transition-colors duration-150 hover:bg-(--surface-2)";

                  return (
                    <li key={item.id}>
                      {item.link ? (
                        <Link className={className} href={item.link} onClick={() => { markRead(item.id); setOpen(false); }}>
                          {content}
                        </Link>
                      ) : (
                        <button className={className} onClick={() => markRead(item.id)} type="button">
                          {content}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
