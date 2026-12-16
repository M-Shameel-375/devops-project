"use client";

import { LogOut, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { Brand } from "@/components/shared/brand";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { ACCESS_LABELS } from "@/modules/admin/lib/permissions";
import { createClient } from "@/lib/supabase/client";
import { hardNavigate } from "@/lib/hard-navigate";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/app-ui/primitives";
import { useAdmin } from "./admin-context";
import { activeNavItem, NAV_SECTIONS, pageTitle } from "./nav-config";
import { NotificationBell, NotificationsProvider } from "./notifications";
import { RefreshButton } from "./refresh-button";

const IDLE_LIMIT_MS = 15 * 60 * 1000;

function SidebarContent({ pathname, onNavigate, onSignOut }: { pathname: string; onNavigate: () => void; onSignOut: () => void }) {
  const admin = useAdmin();
  const active = activeNavItem(pathname);

  return (
    // The same navy sidebar as the member app, so both sides of Skill-Verse look like one product.
    <div className="flex h-full flex-col bg-(--sidebar-bg) text-(--sidebar-text)">
      <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-(--sidebar-line) px-5">
        <Link aria-label="Admin overview" className="rounded-lg" href="/admin" onClick={onNavigate}>
          <Brand light />
        </Link>
        <span className="rounded-md bg-(--sidebar-active) px-1.5 py-0.5 text-[11px] font-semibold text-(--sidebar-strong)">Admin</span>
      </div>

      <nav aria-label="Administration" className="flex-1 overflow-y-auto px-3 py-4">
        {NAV_SECTIONS.map((section) => (
          <div className="mb-5" key={section.title ?? "main"}>
            {section.title && <p className="mb-1.5 px-3 text-xs font-semibold tracking-wider text-(--sidebar-heading) uppercase">{section.title}</p>}
            <ul className="grid gap-0.5">
              {section.items.map(({ href, label, icon: Icon }) => {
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
                    >
                      {current && (
                        <motion.span
                          className="absolute inset-0 rounded-lg bg-(--sidebar-active) shadow-(--shadow-sm)"
                          layoutId="admin-nav-active"
                          transition={{ type: "spring", stiffness: 420, damping: 38 }}
                        />
                      )}
                      <Icon className="relative shrink-0" size={17} />
                      <span className="relative truncate">{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="flex shrink-0 items-center gap-2.5 border-t border-(--sidebar-line) p-3">
        <Link
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1 transition-colors duration-150 hover:bg-(--sidebar-hover)"
          href="/admin/account"
          onClick={onNavigate}
        >
          <Avatar initials={admin.initials} url={admin.avatarUrl} />
          <span className="grid min-w-0">
            <strong className="truncate text-sm font-semibold text-(--sidebar-strong)">{admin.name}</strong>
            <small className="truncate text-xs text-(--sidebar-heading)">{ACCESS_LABELS[admin.access]}</small>
          </span>
        </Link>
        <Button aria-label="Sign out" className="text-(--sidebar-text) hover:bg-(--sidebar-hover) hover:text-(--sidebar-strong)" onClick={onSignOut} size="icon-sm" title="Sign out" type="button" variant="ghost">
          <LogOut size={16} />
        </Button>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/admin";
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const signOut = useCallback(async () => {
    // "local" ends only this admin-panel session. The member session in other tabs stays.
    await createClient("admin").auth.signOut({ scope: "local" });
    hardNavigate("/admin");
  }, []);

  // Signs out after 15 idle minutes, because this panel can change other accounts.
  useEffect(() => {
    let timer = window.setTimeout(() => void signOut(), IDLE_LIMIT_MS);
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void signOut(), IDLE_LIMIT_MS);
    };
    const events = ["click", "keydown", "pointerdown", "touchstart"];

    events.forEach((event) => window.addEventListener(event, reset));
    return () => {
      window.clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, reset));
    };
  }, [signOut]);

  return (
    <NotificationsProvider>
    <div className="relative isolate min-h-svh bg-(--page-cool) text-(--text)">

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-(--sidebar-bg) lg:block print:hidden">
        <SidebarContent onNavigate={closeMenu} onSignOut={() => void signOut()} pathname={pathname} />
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
              className="absolute inset-y-0 left-0 w-[17rem] max-w-[85vw] bg-(--sidebar-bg) shadow-(--shadow-lg)"
              exit={{ x: "-100%" }}
              initial={{ x: "-100%" }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <SidebarContent onNavigate={closeMenu} onSignOut={() => void signOut()} pathname={pathname} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="min-w-0 lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-(--line) bg-(--surface) px-4 sm:px-6 print:hidden">
          <Button
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            className="lg:hidden"
            onClick={() => setMenuOpen((value) => !value)}
            size="icon"
            type="button"
            variant="ghost"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </Button>
          <strong className="hidden truncate text-sm font-semibold text-(--text-muted) sm:block">{pageTitle(pathname)}</strong>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <RefreshButton />
            <NotificationBell />
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto max-w-7xl animate-in px-4 py-6 duration-300 fade-in slide-in-from-bottom-1 sm:px-6 lg:py-8" key={pathname}>
          {children}
        </main>
      </div>
    </div>
    </NotificationsProvider>
  );
}
