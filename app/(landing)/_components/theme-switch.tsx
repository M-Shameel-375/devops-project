"use client";

import { Moon, Sun } from "lucide-react";
import { motion } from "motion/react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import { withViewTransition } from "@/components/shared/motion";
import { Button } from "@/components/ui/button";

const subscribe = () => () => {};

function useDarkTheme() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const dark = mounted && resolvedTheme === "dark";

  return { dark, toggle: () => withViewTransition(() => setTheme(dark ? "light" : "dark")) };
}

/** A two-way light and dark switch for the landing footer. */
export function ThemeSwitch() {
  const { dark, toggle } = useDarkTheme();

  return (
    <button
      aria-checked={dark}
      aria-label="Dark theme"
      className="relative flex h-10 w-[4.75rem] items-center justify-between rounded-lg border border-(--line) bg-(--surface-2) px-2.5 text-(--text-subtle) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary-solid)"
      onClick={toggle}
      role="switch"
      type="button"
    >
      <Sun className="relative z-10" size={15} />
      <Moon className="relative z-10" size={15} />
      <motion.span
        animate={{ x: dark ? 36 : 0 }}
        className="absolute top-1 left-1 grid size-8 place-items-center rounded-md bg-(--primary-solid) text-(--on-primary) shadow-(--shadow-sm)"
        initial={false}
        transition={{ type: "spring", stiffness: 420, damping: 30 }}
      >
        {dark ? <Moon size={15} /> : <Sun size={15} />}
      </motion.span>
    </button>
  );
}

/** The compact version for the landing navbar. */
export function ThemeIconButton() {
  const { dark, toggle } = useDarkTheme();

  return (
    <Button
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={toggle}
      size="icon"
      title={dark ? "Switch to light theme" : "Switch to dark theme"}
      type="button"
      variant="ghost"
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </Button>
  );
}
