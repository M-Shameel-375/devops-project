"use client";

import { AlertTriangle, ArrowRight, Bell, Flag, Inbox, ShieldCheck, UserPlus, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useAdminData } from "@/modules/admin/lib/admin-api";
import { cn } from "@/lib/utils";
import { fetchNotifications } from "@/modules/admin/components/admin-data";
import { useAdmin } from "@/modules/admin/components/shell/admin-context";
import type { AdminNotification as NotificationRow, AdminNotificationKind as NotificationKind } from "@/modules/admin/lib/api-types";
import { formatDateTime } from "@/components/app-ui/primitives";

const KIND_ICONS: Record<NotificationKind, LucideIcon> = {
  Report: Flag,
  Request: Inbox,
  Security: AlertTriangle,
  Signup: UserPlus,
  Admin: ShieldCheck,
};

interface NotificationsValue {
  items: NotificationRow[] | null;
  isRead: (id: string) => boolean;
  unreadCount: number;
  markRead: (id: string) => void;
  markAllRead: () => void;
}

const NotificationsContext = createContext<NotificationsValue | null>(null);

export function useNotifications() {
  const value = useContext(NotificationsContext);
  if (!value) throw new Error("useNotifications must be used inside NotificationsProvider");
  return value;
}

const REFRESH_MS = 60_000;

function readSaved(key: string): ReadonlySet<string> {
  try {
    return new Set(JSON.parse(window.localStorage.getItem(key) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

/**
 * The admin feed: reports, help requests, sign-ups, locked sign-ins and other admins' actions.
 * It refreshes every minute. What you've read is remembered in this browser, per admin.
 */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const admin = useAdmin();
  const storageKey = `sv-admin-read:${admin.id}`;
  const { data, reload } = useAdminData(fetchNotifications, "/api/admin/notifications");
  const [readIds, setReadIds] = useState<ReadonlySet<string>>(() => (typeof window === "undefined" ? new Set() : readSaved(storageKey)));

  useEffect(() => {
    const timer = window.setInterval(() => document.visibilityState === "visible" && void reload(), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [reload]);

  const save = useCallback(
    (next: ReadonlySet<string>) => {
      try {
        // Only ids still in the feed are kept, so the list never grows without end.
        const live = new Set((data ?? []).map((item) => item.id));
        window.localStorage.setItem(storageKey, JSON.stringify([...next].filter((id) => live.has(id))));
      } catch {
        // Read state lasts until the page reloads.
      }
      return next;
    },
    [data, storageKey],
  );

  const isRead = useCallback((id: string) => readIds.has(id), [readIds]);
  const markRead = useCallback((id: string) => setReadIds((current) => save(new Set(current).add(id))), [save]);
  const markAllRead = useCallback(() => setReadIds(save(new Set((data ?? []).map((item) => item.id)))), [data, save]);

  const value = useMemo(
    () => ({
      items: data,
      isRead,
      markRead,
      markAllRead,
      unreadCount: (data ?? []).filter((item) => !readIds.has(item.id)).length,
    }),
    [data, isRead, markRead, markAllRead, readIds],
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function NotificationItem({ item, onSelect, compact }: { item: NotificationRow; onSelect?: () => void; compact?: boolean }) {
  const { isRead, markRead } = useNotifications();
  const Icon = KIND_ICONS[item.kind];
  const unread = !isRead(item.id);

  return (
    <Link
      className={cn("flex items-start gap-3 transition-colors duration-150 hover:bg-(--surface-2)", compact ? "rounded-lg p-2.5" : "px-5 py-3.5")}
      href={item.href}
      onClick={() => {
        markRead(item.id);
        onSelect?.();
      }}
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">
        <Icon size={15} />
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <strong className={cn("text-sm", unread ? "font-semibold" : "font-medium text-(--text-muted)")}>{item.title}</strong>
        <span className={cn("text-[13px] text-(--text-muted)", compact && "truncate")}>{item.detail}</span>
        <small className="text-xs text-(--text-subtle)">{formatDateTime(item.createdAt)}</small>
      </span>
      {unread && <span aria-label="Unread" className="mt-1.5 size-2 shrink-0 rounded-full bg-(--primary-solid)" />}
    </Link>
  );
}

const PREVIEW_COUNT = 4;

export function NotificationBell() {
  const { items, unreadCount, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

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

  return (
    <div className="sm:relative" ref={rootRef}>
      <Button
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
        className="relative"
        onClick={() => setOpen((value) => !value)}
        size="icon"
        title="Notifications"
        type="button"
        variant="ghost"
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-(--primary-solid) px-1 text-[10px] leading-none font-semibold text-(--on-primary)">
            {unreadCount}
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
              <button
                className="rounded-md text-[13px] font-semibold text-(--primary-text) transition-opacity duration-150 hover:underline disabled:opacity-50 disabled:hover:no-underline"
                disabled={unreadCount === 0}
                onClick={markAllRead}
                type="button"
              >
                Mark all as read
              </button>
            </header>

            <div className="grid gap-0.5 p-1.5">
              {(items ?? []).slice(0, PREVIEW_COUNT).map((item) => (
                <NotificationItem compact item={item} key={item.id} onSelect={() => setOpen(false)} />
              ))}
            </div>

            <Link
              className="group flex items-center justify-center gap-1.5 border-t border-(--line) py-3 text-sm font-semibold text-(--text) transition-colors duration-150 hover:bg-(--surface-2)"
              href="/admin/notifications"
              onClick={() => setOpen(false)}
            >
              View more
              <ArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" size={14} />
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
