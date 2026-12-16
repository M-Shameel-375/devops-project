"use client";

import { Compass, LayoutDashboard, Menu, MessagesSquare, Search, type LucideIcon } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";

import { cn } from "@/lib/utils";
import { prefetchProps } from "./page-data";
import { useChatInbox } from "@/shared/chat/chat-inbox";

const TABS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/matches", label: "Matches", icon: Search },
  { href: "/messages", label: "Chats", icon: MessagesSquare },
];

const SPRING = { type: "spring", stiffness: 520, damping: 38, mass: 0.8 } as const;

/**
 * Phones get a floating tab dock at the bottom, where thumbs reach.
 * The highlight slides to a tab the moment it's tapped, before the page has loaded.
 * "More" opens the full menu for everything else.
 */
export function BottomNav({ pathname, onMore, className }: { pathname: string; onMore: () => void; className?: string }) {
  const { unreadTotal } = useChatInbox();
  // The tapped tab, remembered with the page it was tapped on. Once the page changes, the address decides again.
  const [tapped, setTapped] = useState<{ href: string; from: string } | null>(null);
  const fromAddress = TABS.find((tab) => pathname === tab.href || pathname.startsWith(`${tab.href}/`))?.href ?? null;
  const active = tapped && tapped.from === pathname ? tapped.href : fromAddress;

  // Its own GPU layer, pinned to the bottom edge, so it stays put while the browser bar hides and shows on scroll.
  return (
    <nav aria-label="Main" className={cn("fixed inset-x-0 bottom-0 z-40 translate-z-0 px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] will-change-transform backface-hidden lg:hidden", className)}>
      <LayoutGroup id="bottom-nav">
        <ul className="mx-auto grid max-w-md grid-cols-5 gap-1 rounded-[1.6rem] border border-(--line) bg-(--surface-glass) p-1.5 shadow-(--shadow-lg) backdrop-blur-xl">
          {TABS.map(({ href, label, icon: Icon }) => {
            const current = active === href;
            return (
              <li key={href}>
                <Link
                  aria-current={current ? "page" : undefined}
                  className="relative flex h-13 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-(--primary-solid)"
                  href={href}
                  onClick={() => setTapped({ href, from: pathname })}
                  {...prefetchProps(href)}
                >
                  {current && <motion.span className="absolute inset-0 rounded-xl bg-(--primary-solid) shadow-(--shadow-md)" layoutId="tab-highlight" transition={SPRING} />}
                  <motion.span animate={{ y: current ? -1 : 0, scale: current ? 1.08 : 1 }} className="relative" transition={SPRING} whileTap={{ scale: 0.86 }}>
                    <Icon className={cn("transition-colors duration-200", current ? "text-(--on-primary)" : "text-(--text-muted)")} size={20} strokeWidth={current ? 2.4 : 2} />
                    {href === "/messages" && unreadTotal > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 grid h-4 min-w-4 place-items-center rounded-full border-2 border-(--surface) bg-(--danger) px-1 text-[9.5px] leading-none font-semibold text-(--on-status)">
                        {unreadTotal > 99 ? "99+" : unreadTotal}
                      </span>
                    )}
                  </motion.span>
                  <span className={cn("relative transition-colors duration-200", current ? "text-(--on-primary)" : "text-(--text-muted)")}>{label}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <motion.button className="flex h-13 w-full flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold text-(--text-muted)" onClick={onMore} type="button" whileTap={{ scale: 0.9 }}>
              <Menu size={20} />
              <span>More</span>
            </motion.button>
          </li>
        </ul>
      </LayoutGroup>
    </nav>
  );
}
