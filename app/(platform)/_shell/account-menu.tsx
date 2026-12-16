"use client";

import { ArrowRight, ChevronDown, LayoutDashboard, LogOut, ShieldCheck, SlidersHorizontal, UserRound } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Avatar } from "@/components/app-ui/primitives";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { clearData } from "@/lib/api-client";
import { createClient } from "@/lib/supabase/client";
import { hardNavigate } from "@/lib/hard-navigate";
import { cn } from "@/lib/utils";
import { profileCompleteness } from "@/shared/account/completeness";
import { useAppUser } from "@/shared/auth/app-user-context";

const LINKS = [
  { href: "/account/profile", label: "Profile", icon: UserRound },
  { href: "/account/security", label: "Sign-in and security", icon: ShieldCheck },
  { href: "/account/preferences", label: "Preferences", icon: SlidersHorizontal },
];

/** The menu behind the avatar: account pages, appearance and signing out. */
export function AccountMenu() {
  const user = useAppUser();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  // A thin profile gets a yellow dot on the avatar and a shortcut to finish it.
  const completeness = profileCompleteness(user);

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

  async function signOut() {
    await createClient().auth.signOut();
    clearData();
    hardNavigate("/login");
  }

  return (
    <div className="relative" ref={rootRef}>
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        className={cn(
          "flex h-10 items-center gap-1.5 rounded-lg p-1 pr-1.5 transition-colors duration-150 hover:bg-(--surface-2) focus-visible:outline-2 focus-visible:outline-(--primary-solid)",
          open && "bg-(--surface-2)",
        )}
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <span className="relative">
          <Avatar initials={user.initials} size="sm" url={user.avatarUrl} />
          {completeness.low && (
            <span className="absolute -top-0.5 -right-0.5 flex size-3">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-(--warning) opacity-60 motion-reduce:hidden" />
              <span className="relative size-3 rounded-full border-2 border-(--surface) bg-(--warning)" title="Your profile is incomplete" />
            </span>
          )}
        </span>
        <span className="sr-only">{completeness.low ? "Your profile is incomplete." : ""}</span>
        <ChevronDown className={cn("text-(--text-subtle) transition-transform duration-200", open && "rotate-180")} size={14} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute top-[calc(100%+6px)] right-0 z-40 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-(--line) bg-(--surface) shadow-(--shadow-lg)"
            exit={{ opacity: 0, y: -4 }}
            initial={{ opacity: 0, y: -4 }}
            role="menu"
            transition={{ duration: 0.16 }}
          >
            <div className="flex items-center gap-3 border-b border-(--line) p-4">
              <Avatar initials={user.initials} url={user.avatarUrl} />
              <span className="grid min-w-0">
                <strong className="truncate text-sm font-semibold">{user.name}</strong>
                <small className="truncate text-[13px] text-(--text-muted)">{user.email}</small>
              </span>
            </div>

            {completeness.low && (
              <Link className="group mx-1.5 mt-1.5 flex items-center gap-3 rounded-lg border border-(--warning-line) bg-(--warning-soft) p-3 transition-colors duration-150 hover:border-(--warning)" href="/welcome" onClick={() => setOpen(false)} role="menuitem">
                <span className="grid min-w-0 flex-1 gap-1">
                  <strong className="text-[13px] font-semibold">Complete your profile</strong>
                  <span className="h-1.5 overflow-hidden rounded-full bg-(--surface)">
                    <span className="block h-full rounded-full bg-(--warning)" style={{ width: `${completeness.percent}%` }} />
                  </span>
                  <small className="text-xs text-(--text-muted)">{completeness.percent}% done · {completeness.missing.length} {completeness.missing.length === 1 ? "thing" : "things"} left for the best experience</small>
                </span>
                <ArrowRight className="shrink-0 text-(--text-muted) transition-transform duration-200 group-hover:translate-x-0.5" size={15} />
              </Link>
            )}

            <div className="grid gap-0.5 p-1.5">
              <Link className="flex h-9.5 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium transition-colors duration-150 hover:bg-(--surface-2)" href="/dashboard" onClick={() => setOpen(false)} role="menuitem">
                <LayoutDashboard className="text-(--text-muted)" size={16} /> Dashboard
              </Link>
              {LINKS.map(({ href, label, icon: Icon }) => (
                <Link className="flex h-9.5 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium transition-colors duration-150 hover:bg-(--surface-2)" href={href} key={href} onClick={() => setOpen(false)} role="menuitem">
                  <Icon className="text-(--text-muted)" size={16} /> {label}
                </Link>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-(--line) p-3">
              <span className="text-sm text-(--text-muted)">Appearance</span>
              <ThemeToggle />
            </div>

            <div className="border-t border-(--line) p-1.5">
              <button
                className="flex h-9.5 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-(--danger) transition-colors duration-150 hover:bg-(--danger-soft)"
                onClick={() => void signOut()}
                role="menuitem"
                type="button"
              >
                <LogOut size={16} /> Sign out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
