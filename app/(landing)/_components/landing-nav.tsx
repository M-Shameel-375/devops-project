"use client";

import { Menu, X } from "lucide-react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Brand } from "@/components/shared/brand";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { modules, type ModuleId } from "../landing-data";
import { useLanding } from "./landing-provider";
import { ThemeIconButton } from "./theme-switch";

const EASE = [0.22, 1, 0.36, 1] as const;

export function LandingNav() {
  const { ready, activeModule } = useLanding();
  const { scrollY } = useScroll();
  const [floating, setFloating] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hovered, setHovered] = useState<ModuleId | null>(null);
  const [inModules, setInModules] = useState(false);
  const [pill, setPill] = useState({ x: 0, width: 0 });
  const linkRefs = useRef(new Map<ModuleId, HTMLAnchorElement>());

  useMotionValueEvent(scrollY, "change", (value) => {
    setFloating(value > 32);
    if (value > 32) setMenuOpen(false);
  });

  useEffect(() => {
    const section = document.querySelector("#modules");
    if (!section) return;

    const observer = new IntersectionObserver(([entry]) => setInModules(entry.isIntersecting), {
      rootMargin: "-40% 0px -40% 0px",
    });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  // The highlight follows the hovered tab, and otherwise marks the module on screen.
  const highlighted = hovered ?? (inModules ? activeModule : null);

  useEffect(() => {
    const link = highlighted && linkRefs.current.get(highlighted);
    if (!link) return;

    const frame = requestAnimationFrame(() => setPill({ x: link.offsetLeft, width: link.offsetWidth }));
    return () => cancelAnimationFrame(frame);
  }, [highlighted]);


  return (
    <motion.header
      animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: -16 }}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 sm:px-5"
      initial={false}
      transition={{ duration: 0.6, ease: EASE }}
    >
      <motion.div
        animate={floating ? { maxWidth: 1160, y: 10 } : { maxWidth: 1280, y: 6 }}
        className={cn(
          "pointer-events-auto mx-auto flex h-16 items-center gap-4 rounded-xl border pr-2.5 pl-4 transition-[background-color,border-color,box-shadow] duration-300 lg:pl-5",
          floating
            ? "border-(--line) bg-(--surface-glass) shadow-(--shadow-md) backdrop-blur-xl"
            : "border-transparent bg-transparent",
        )}
        initial={false}
        transition={{ duration: 0.45, ease: EASE }}
      >
        <Link aria-label="Skill-Verse home" className="shrink-0 rounded-lg" href="/">
          <Brand />
        </Link>

        <nav aria-label="Modules" className="hidden flex-1 justify-center lg:flex">
          <div className="relative flex items-center gap-1" onPointerLeave={() => setHovered(null)}>
            <motion.span
              animate={{ opacity: highlighted ? 1 : 0, x: pill.x, width: pill.width }}
              aria-hidden="true"
              className="absolute top-0 left-0 h-full rounded-lg bg-(--primary-soft)"
              initial={false}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
            />
            {modules.map(({ id, label }) => (
              <Link
                className={cn(
                  "relative rounded-lg px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-(--primary-solid)",
                  highlighted === id ? "text-(--on-primary-soft)" : "text-(--text-muted)",
                )}
                href={`/features/${id}`}
                key={id}
                onPointerEnter={() => setHovered(id)}
                ref={(element) => {
                  if (element) linkRefs.current.set(id, element);
                  else linkRefs.current.delete(id);
                }}
              >
                {label}
              </Link>
            ))}
          </div>
        </nav>

        <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
          <ThemeIconButton />
          <Button asChild className="hidden lg:inline-flex" variant="ghost">
            <Link href="/login">Login</Link>
          </Button>
          <Button asChild className="hidden sm:inline-flex">
            <Link href="/signup">Sign up</Link>
          </Button>
          <Button
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="lg:hidden"
            onClick={() => setMenuOpen((value) => !value)}
            size="icon"
            type="button"
            variant="outline"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </Button>
        </div>
      </motion.div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            animate={{ opacity: 1, y: floating ? 18 : 12 }}
            className="pointer-events-auto mx-auto max-w-xl rounded-xl border border-(--line) bg-(--surface) p-2.5 shadow-(--shadow-lg) lg:hidden"
            exit={{ opacity: 0, y: 4 }}
            initial={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.2, ease: EASE }}
          >
            {modules.map(({ id, label, summary, icon: Icon }) => (
              <Link
                className="flex items-center gap-3 rounded-lg p-2.5 transition-colors hover:bg-(--surface-2)"
                href={`/features/${id}`}
                key={id}
                onClick={() => setMenuOpen(false)}
              >
                <span className="grid size-10 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">
                  <Icon size={18} />
                </span>
                <span className="grid">
                  <strong className="text-sm font-bold">{label}</strong>
                  <small className="text-xs text-(--text-muted)">{summary}</small>
                </span>
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-(--line) pt-2.5">
              <Button asChild variant="outline">
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild>
                <Link href="/signup">Sign up</Link>
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
