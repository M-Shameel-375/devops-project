"use client";

import { BookOpen, Menu, X } from "lucide-react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { Brand } from "@/components/shared/brand";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AccountMenu } from "./account-menu";
import { BottomNav } from "./bottom-nav";
import { ChatInboxProvider, useChatInbox } from "@/shared/chat/chat-inbox";
import { useReduceMotion } from "@/shared/platform/display-prefs";
import { ShellChromeContext, ShellTitleContext } from "@/shared/platform/shell-chrome";
import { GlobalSearch } from "./global-search";
import { LiveUpdates } from "./live-updates";
import { ReturnToCall } from "./return-to-call";
import { activeNavItem, NAV_SECTIONS } from "./nav-config";
import { NotificationBell } from "./notification-bell";
import { prefetchProps, warmUpPages } from "./page-data";

/** The navy sidebar: the brand, then the menu by section. */
function SidebarContent({ pathname, onNavigate }: { pathname: string; onNavigate: () => void }) {
  const active = activeNavItem(pathname);
  const { unreadTotal } = useChatInbox();

  return (
    <div className="flex h-full flex-col bg-(--sidebar-bg) text-(--sidebar-text)">
      <Link aria-label="Dashboard" className="flex h-16 shrink-0 items-center gap-2.5 border-b border-(--sidebar-line) px-5" href="/dashboard" onClick={onNavigate}>
        <Brand light />
      </Link>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4">
        {NAV_SECTIONS.map((section) => (
          <div className="mb-5" key={section.title ?? "main"}>
            {section.title && <p className="mb-1.5 px-3 text-xs font-semibold tracking-wider text-(--sidebar-heading) uppercase">{section.title}</p>}
            <ul className="grid gap-0.5">
              {section.items.map(({ href, label, icon: Icon, soon }) => {
                if (soon) {
                  return (
                    <li className="flex h-10 items-center gap-3 px-3 text-sm font-medium opacity-60" key={href}>
                      <Icon className="shrink-0" size={17} /> <span className="truncate">{label}</span>
                      <span className="ml-auto rounded-md bg-(--sidebar-hover) px-1.5 py-0.5 text-[11px] font-semibold">Soon</span>
                    </li>
                  );
                }
                const current = active?.href === href;
                return (
                  <li key={href}>
                    <Link
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        "relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-(--sidebar-strong)",
                        current ? "font-semibold text-(--sidebar-strong)" : "hover:bg-(--sidebar-hover) hover:text-(--sidebar-strong)",
                      )}
                      href={href}
                      onClick={onNavigate}
                      {...prefetchProps(href)}
                    >
                      {current && <motion.span className="absolute inset-0 rounded-lg bg-(--sidebar-active) shadow-(--shadow-sm)" layoutId="app-nav-active" transition={{ type: "spring", stiffness: 420, damping: 38 }} />}
                      <Icon className="relative shrink-0" size={17} />
                      <span className="relative truncate">{label}</span>
                      {href === "/messages" && unreadTotal > 0 && (
                        <span className="relative ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-(--sidebar-strong) px-1.5 text-[11px] font-semibold text-(--sidebar-bg)">
                          {unreadTotal > 99 ? "99+" : unreadTotal}<span className="sr-only"> unread messages</span>
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );
}

/** A slim navy rail of icons, for Messages, where the chat needs the room. */
function SidebarRail({ pathname }: { pathname: string }) {
  const active = activeNavItem(pathname);
  const { unreadTotal } = useChatInbox();
  const items = NAV_SECTIONS.flatMap((section) => section.items).filter((item) => !item.soon);

  return (
    <nav aria-label="Main" className="flex h-full flex-col items-center gap-1 bg-(--sidebar-bg) py-3 text-(--sidebar-text)">
      <Link aria-label="Dashboard" className="mb-3 grid size-10 place-items-center rounded-lg text-white" href="/dashboard">
        <BookOpen className="h-7 w-7" strokeWidth={2.5} />
      </Link>
      {items.map(({ href, label, icon: Icon }) => (
        <Link
          aria-current={active?.href === href ? "page" : undefined}
          aria-label={label}
          className={cn("relative grid size-10 place-items-center rounded-lg transition-colors duration-150", active?.href === href ? "bg-(--sidebar-active) text-(--sidebar-strong)" : "hover:bg-(--sidebar-hover) hover:text-(--sidebar-strong)")}
          href={href}
          key={href}
          title={label}
          {...prefetchProps(href)}
        >
          <Icon size={18} />
          {href === "/messages" && unreadTotal > 0 && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-(--sidebar-strong)" />}
        </Link>
      ))}
    </nav>
  );
}

/** A dot on the menu button when the sidebar is hidden and messages are waiting. */
function MenuUnreadDot() {
  const { unreadTotal } = useChatInbox();
  return unreadTotal > 0 ? <span aria-label={`${unreadTotal} unread messages`} className="absolute top-1.5 right-1.5 size-2.5 animate-in rounded-full border-2 border-(--surface) bg-(--primary-solid) zoom-in-50" /> : null;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/dashboard";
  const [menuOpen, setMenuOpen] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const title = activeNavItem(pathname)?.label ?? (pathname.startsWith("/people/") ? "Member profile" : "Skill-Verse");
  const fullBleed = pathname.startsWith("/messages");
  const firstPath = useRef(pathname);
  const reduceMotion = useReduceMotion();

  // Once the app is idle, load the common pages' data so they open without a skeleton.
  useEffect(() => warmUpPages(firstPath.current), []);

  return (
    <ChatInboxProvider>
      <ShellChromeContext value={setImmersive}>
      <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>
      <ShellTitleContext value={title}>
      <div className="relative isolate min-h-svh bg-(--page-cool) text-(--text)">
        <LiveUpdates />
        <ReturnToCall pathname={pathname} />

        {/* One sidebar that narrows to a rail of icons on Messages, and widens again when you leave. */}
        <aside className={cn("fixed inset-y-0 left-0 z-40 hidden overflow-hidden bg-(--sidebar-bg) transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:block", fullBleed ? "w-16" : "w-64")}>
          <div aria-hidden={fullBleed} className={cn("absolute inset-y-0 left-0 w-64 transition-opacity duration-200", fullBleed ? "pointer-events-none opacity-0" : "opacity-100 delay-100")} inert={fullBleed}>
            <SidebarContent onNavigate={closeMenu} pathname={pathname} />
          </div>
          <div aria-hidden={!fullBleed} className={cn("absolute inset-y-0 left-0 w-16 transition-opacity duration-200", fullBleed ? "opacity-100 delay-150" : "pointer-events-none opacity-0")} inert={!fullBleed}>
            <SidebarRail pathname={pathname} />
          </div>
        </aside>

        <AnimatePresence>
          {menuOpen && (
            <div className="fixed inset-0 z-60 lg:hidden">
              <motion.button
                animate={{ opacity: 1 }}
                aria-label="Close navigation"
                className="absolute inset-0 bg-(--overlay) backdrop-blur-[2px]"
                exit={{ opacity: 0 }}
                initial={{ opacity: 0 }}
                onClick={closeMenu}
                transition={{ duration: 0.2 }}
                type="button"
              />
              <motion.aside
                animate={{ x: 0 }}
                className="absolute inset-y-0 left-0 w-[17rem] max-w-[85vw] overflow-hidden rounded-r-2xl shadow-(--shadow-lg)"
                exit={{ x: "-100%" }}
                initial={{ x: "-100%" }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                <SidebarContent onNavigate={closeMenu} pathname={pathname} />
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        <div className={cn("min-w-0 transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]", fullBleed ? "lg:pl-16" : "lg:pl-64")}>
          <header className={cn("sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-(--line) bg-(--surface) px-3 sm:h-16 sm:px-6", immersive && "max-md:hidden")}>
            <Button
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              // Phones use the tab bar's "More" instead, except in chats where the tab bar is hidden.
              className={cn("relative", fullBleed ? "lg:hidden" : "hidden")}
              onClick={() => setMenuOpen((value) => !value)}
              size="icon"
              type="button"
              variant="ghost"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
              {!menuOpen && <MenuUnreadDot />}
            </Button>
            <strong className="truncate pl-1 font-heading text-lg font-semibold">{title}</strong>
            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
              <GlobalSearch />
              <NotificationBell />
              <AccountMenu />
            </div>
          </header>

          <main className={cn("animate-in duration-300 fade-in", fullBleed ? "overflow-hidden" : "mx-auto max-w-7xl px-3.5 pt-3 pb-28 slide-in-from-bottom-1 sm:px-6 sm:pt-5 lg:px-8 lg:py-8")} key={pathname}>
            {children}
          </main>
          {/* Chats use the whole screen on phones, like a messaging app, so the tab bar steps aside there. */}
          {/* In chats the tab bar shows on the conversation list only, and only on phones. */}
          {(!fullBleed || !immersive) && <BottomNav className={fullBleed ? "md:hidden" : undefined} onMore={() => setMenuOpen(true)} pathname={pathname} />}
        </div>
      </div>
      </ShellTitleContext>
      </MotionConfig>
      </ShellChromeContext>
    </ChatInboxProvider>
  );
}
