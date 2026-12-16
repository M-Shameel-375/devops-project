"use client";

import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, type KeyboardEvent } from "react";

import { cn } from "@/lib/utils";
import { modules, type LandingModule, type ModuleId } from "../landing-data";
import { useLanding } from "./landing-provider";
import { modulePreviews } from "./module-previews";
import { Reveal, SectionHeading } from "./section-heading";

const EASE = [0.22, 1, 0.36, 1] as const;
// A short pause before opening, so sweeping the pointer across the row doesn't flick every column open.
const HOVER_INTENT_MS = 220;

function ModuleCopy({ module }: { module: LandingModule }) {
  return (
    <div>
      <h3 className="font-heading text-[clamp(1.5rem,2.4vw,2rem)] leading-[1.15] font-extrabold tracking-[-0.02em] text-balance">
        {module.title}
      </h3>
      <p className="mt-3 leading-relaxed text-(--text-muted)">{module.description}</p>
      <ul className="mt-5 grid gap-2.5">
        {module.points.map((point) => (
          <li className="flex items-center gap-2.5 text-[14.5px] font-semibold" key={point}>
            <Check className="shrink-0 text-(--primary-text)" size={16} strokeWidth={2.75} />
            {point}
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link className="group inline-flex items-center gap-2 font-bold text-(--primary-text)" href={`/features/${module.id}`}>
          See how {module.label} works
          <ArrowRight className="transition-transform duration-200 group-hover:translate-x-1" size={17} />
        </Link>
        <Link className="text-[14.5px] font-semibold text-(--text-muted) hover:text-(--text)" href="/signup">{module.action}</Link>
      </div>
    </div>
  );
}

/** Wide screens: four columns, and the active one opens to fill the row. */
function ModuleColumns() {
  const { activeModule, setActiveModule } = useLanding();
  const reduced = useReducedMotion();
  const tabRefs = useRef(new Map<ModuleId, HTMLButtonElement>());
  const hoverTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);

  function hoverOpen(id: ModuleId) {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setActiveModule(id), HOVER_INTENT_MS);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

    event.preventDefault();
    const current = modules.findIndex((item) => item.id === activeModule);
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = modules[(current + step + modules.length) % modules.length];
    setActiveModule(next.id);
    tabRefs.current.get(next.id)?.focus();
  }

  return (
    <div aria-label="Skill-Verse modules" className="hidden h-[34rem] gap-3 xl:flex" onKeyDown={handleKeyDown} role="tablist">
      {modules.map((module, index) => {
        const { id, label, summary, icon: Icon } = module;
        const active = activeModule === id;
        const Preview = modulePreviews[id];

        return (
          <motion.div
            // A spring, not a timed curve: the columns trade space smoothly even when the pointer moves fast.
            animate={{ flexGrow: active ? 1 : 0 }}
            className={cn(
              "relative min-w-0 basis-22 overflow-hidden rounded-xl border transition-[border-color,background-color] duration-500",
              active ? "border-(--primary-soft-line) bg-(--surface)" : "border-(--line) bg-(--surface)/70 hover:bg-(--surface)",
            )}
            initial={false}
            key={id}
            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 22, mass: 1 }}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse" && !active) hoverOpen(id);
            }}
            onPointerLeave={() => window.clearTimeout(hoverTimer.current)}
          >
            <button
              aria-selected={active}
              aria-label={label}
              className={cn(
                "group absolute inset-0 flex flex-col items-center justify-between py-6 transition-opacity ease-out focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--primary-solid)",
                // The label comes back only once the column has mostly closed.
                active ? "pointer-events-none opacity-0 duration-150" : "opacity-100 delay-200 duration-300",
              )}
              onClick={() => setActiveModule(id)}
              ref={(element) => {
                if (element) tabRefs.current.set(id, element);
                else tabRefs.current.delete(id);
              }}
              role="tab"
              tabIndex={active ? 0 : -1}
              type="button"
            >
              <span className="grid size-11 place-items-center rounded-lg bg-(--surface-3) text-(--text-muted) transition-colors duration-200 group-hover:bg-(--primary-soft) group-hover:text-(--on-primary-soft)">
                <Icon size={19} />
              </span>
              <span className="font-heading text-[17px] font-extrabold whitespace-nowrap [writing-mode:vertical-rl]">{label}</span>
              <span className="font-heading text-sm font-bold text-(--text-subtle)">{String(index + 1).padStart(2, "0")}</span>
            </button>

            <AnimatePresence initial={false}>
              {active && (
                <motion.div
                  animate={{ opacity: 1, x: 0 }}
                  className="absolute inset-y-0 left-0 grid w-[calc(min(100vw,80rem)-4rem-3*5.5rem-2.25rem)] grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-10 p-10"
                  exit={{ opacity: 0, x: -8, transition: { duration: 0.22, ease: EASE } }}
                  initial={{ opacity: 0, x: 12 }}
                  role="tabpanel"
                  transition={{ duration: 0.45, delay: 0.3, ease: EASE }}
                >
                  <div>
                    <p className="mb-3 flex items-center gap-2.5 text-[13.5px] font-bold text-(--primary-text)">
                      <span className="grid size-8 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">
                        <Icon size={16} />
                      </span>
                      {label} · {summary}
                    </p>
                    <ModuleCopy module={module} />
                  </div>
                  <Preview />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}

/** Small screens: the same modules as an accordion. */
function ModuleAccordion() {
  const { activeModule, setActiveModule } = useLanding();

  return (
    <div className="grid gap-3 xl:hidden">
      {modules.map((module) => {
        const { id, label, summary, icon: Icon } = module;
        const active = activeModule === id;
        const Preview = modulePreviews[id];

        return (
          <div
            className={cn(
              "overflow-hidden rounded-xl border bg-(--surface) transition-colors duration-300",
              active ? "border-(--primary-soft-line)" : "border-(--line)",
            )}
            key={id}
          >
            <button
              aria-expanded={active}
              className="flex w-full items-center gap-3 p-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--primary-solid)"
              onClick={() => setActiveModule(id)}
              type="button"
            >
              <span
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-lg transition-colors duration-200",
                  active ? "bg-(--primary-solid) text-(--on-primary)" : "bg-(--surface-3) text-(--text-muted)",
                )}
              >
                <Icon size={18} />
              </span>
              <span className="grid min-w-0 flex-1">
                <strong className="font-heading font-extrabold">{label}</strong>
                <small className="text-[13px] text-(--text-muted)">{summary}</small>
              </span>
              <ChevronDown
                className={cn("shrink-0 text-(--text-subtle) transition-transform duration-300", active && "rotate-180")}
                size={18}
              />
            </button>

            <AnimatePresence initial={false}>
              {active && (
                <motion.div
                  animate={{ height: "auto", opacity: 1 }}
                  className="overflow-hidden"
                  exit={{ height: 0, opacity: 0 }}
                  initial={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.34, ease: EASE }}
                >
                  <div className="grid items-center gap-7 px-4 pb-5 sm:px-6 sm:pb-6 md:grid-cols-2">
                    <ModuleCopy module={module} />
                    <Preview />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

export function ModulesSection() {
  const { activeModule } = useLanding();

  // The accordion changes height with its module, which moves everything below.
  useEffect(() => {
    const timer = window.setTimeout(() => ScrollTrigger.refresh(), 450);
    return () => window.clearTimeout(timer);
  }, [activeModule]);

  return (
    <section aria-labelledby="modules-title" className="relative py-24 sm:py-32" id="modules">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          description="One account opens all of them. Open a module to see how it works, then try the example inside."
          eyebrow="Four ways to learn"
          id="modules-title"
          title="Choose the support that fits the skill."
        />

        <Reveal className="mt-12 scroll-mt-24 lg:mt-14" delay={0.1} id="module-explorer">
          <ModuleColumns />
          <ModuleAccordion />
        </Reveal>
      </div>
    </section>
  );
}
