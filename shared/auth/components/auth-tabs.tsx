"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState } from "react";

import { cn } from "@/lib/utils";
import { AUTH_SWITCH_TRANSITION } from "./animated-height";

const TABS = [
  { href: "/login", label: "Sign in" },
  { href: "/signup", label: "Create account" },
];

/** Switches between the two pages new and returning members land on. */
export function AuthTabs({ pathname }: { pathname: string }) {
  const reduceMotion = useReducedMotion();
  const [clicked, setClicked] = useState<string | null>(null);
  const [lastPathname, setLastPathname] = useState(pathname);

  // The route has arrived, so it decides which tab is active again.
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setClicked(null);
  }

  // Moves as soon as it's clicked, without waiting for the next page.
  const current = clicked ?? pathname;
  const activeIndex = TABS.findIndex((tab) => tab.href === current);

  return (
    <nav aria-label="Account" className="relative mb-6 grid grid-cols-2 rounded-lg bg-(--surface-2) p-1">
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-1 right-1 left-1">
        <motion.span
          animate={{ x: `${activeIndex * 100}%` }}
          className="block h-full w-1/2 rounded-md bg-(--surface) shadow-(--shadow-sm)"
          initial={false}
          transition={reduceMotion ? { duration: 0 } : AUTH_SWITCH_TRANSITION}
        />
      </span>

      {TABS.map(({ href, label }) => {
        const active = current === href;

        return (
          <Link
            aria-current={pathname === href ? "page" : undefined}
            className={cn(
              "relative rounded-md py-2 text-center text-sm font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-(--primary-solid)",
              active ? "text-(--text)" : "text-(--text-muted) hover:text-(--text)",
            )}
            href={href}
            key={href}
            onClick={() => setClicked(href)}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
