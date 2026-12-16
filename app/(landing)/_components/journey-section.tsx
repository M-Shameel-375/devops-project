"use client";

import { Award, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { AnimatePresence, animate, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { gapStats, journey, modules } from "../landing-data";
import { Reveal, SectionHeading } from "./section-heading";

const RADIUS = 58;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const STEP_MS = 5000;

function CountUp({ value, decimals, suffix }: { value: number; decimals: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.8 });

  useEffect(() => {
    if (!inView) return;

    const controls = animate(0, value, {
      duration: 1.6,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (current) => {
        if (ref.current) ref.current.textContent = `${current.toFixed(decimals)}${suffix}`;
      },
    });
    return () => controls.stop();
  }, [inView, value, decimals, suffix]);

  // The final figure is in the markup, so it is correct before any animation runs.
  return <span ref={ref}>{`${value.toFixed(decimals)}${suffix}`}</span>;
}

/** The three figures about the graduate job market. */
function GapStats() {
  return (
    <>
      <Reveal className="mt-14 grid overflow-hidden rounded-xl border border-(--line) bg-(--bg) sm:grid-cols-3">
        {gapStats.map((stat, index) => (
          <div className={cn("group p-7 transition-colors duration-300 hover:bg-(--surface-2) lg:p-9", index > 0 && "border-t border-(--line) sm:border-t-0 sm:border-l")} key={stat.label}>
            <p className="font-heading text-[clamp(2.4rem,4.4vw,3.5rem)] leading-none font-extrabold tracking-tight text-(--primary-text)">
              <CountUp decimals={stat.decimals} suffix={stat.suffix} value={stat.value} />
            </p>
            <p className="mt-3 min-h-11 text-[15px] leading-snug text-(--text-muted)">{stat.label}</p>
            <div aria-hidden="true" className="mt-5 h-1 overflow-hidden rounded-full bg-(--surface-3)">
              <motion.div
                className="h-full rounded-full bg-(--primary-solid)"
                initial={{ width: 0 }}
                transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
                viewport={{ once: true, amount: 0.8 }}
                whileInView={{ width: stat.bar === null ? "100%" : `${stat.bar}%` }}
              />
            </div>
          </div>
        ))}
      </Reveal>
      <p className="mt-6 text-center text-[13px] text-(--text-subtle)">
        Pakistan&apos;s IT/CS graduate market. Source: P@SHA, 2025-26, as cited in the Skill-Verse project proposal.
      </p>
    </>
  );
}

/** The example learner's score, and the proof they've earned so far. */
function ScoreCard({ step }: { step: number }) {
  const current = journey[step];
  return (
    <div className="flex items-center gap-5 rounded-2xl border border-(--line) bg-(--surface) p-5 shadow-(--shadow-md) lg:flex-col lg:items-start lg:p-6">
      <div className="relative size-24 shrink-0 sm:size-32">
        <svg aria-hidden="true" className="size-full -rotate-90" viewBox="0 0 136 136">
          <circle className="fill-none stroke-(--surface-3)" cx="68" cy="68" r={RADIUS} strokeWidth="11" />
          <motion.circle
            animate={{ strokeDashoffset: CIRCUMFERENCE * (1 - current.score / 100) }}
            className="fill-none stroke-(--primary-solid)"
            cx="68"
            cy="68"
            initial={false}
            r={RADIUS}
            strokeDasharray={CIRCUMFERENCE}
            strokeLinecap="round"
            strokeWidth="11"
            transition={{ type: "spring", stiffness: 70, damping: 18 }}
          />
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <motion.strong animate={{ scale: 1 }} className="font-heading text-3xl leading-none font-extrabold sm:text-4xl" initial={{ scale: 1.12 }} key={current.score}>
            {current.score}
          </motion.strong>
          <small className="mt-0.5 text-[11px] text-(--text-subtle)">Trust Score</small>
        </div>
      </div>
      <div className="min-w-0">
        <p className="font-heading text-lg font-extrabold">Ayesha, CS graduate</p>
        <p className="text-xs text-(--text-subtle)">An example, not a real user</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <AnimatePresence initial={false}>
            {journey.slice(0, step + 1).map(({ proof }) => (
              <motion.span
                animate={{ opacity: 1, scale: 1 }}
                className="inline-flex items-center gap-1 rounded-md bg-(--primary-soft) px-2.5 py-1 text-xs font-bold text-(--on-primary-soft)"
                exit={{ opacity: 0, scale: 0.8 }}
                initial={{ opacity: 0, scale: 0.8 }}
                key={proof}
                layout
              >
                <Award size={12} />
                {proof}
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

/** The four weeks as a track that fills up to the current one. */
function WeekTrack({ step, onChoose }: { step: number; onChoose: (index: number) => void }) {
  return (
    <div className="relative">
      <div aria-hidden="true" className="absolute top-4 right-[12.5%] left-[12.5%] h-1 rounded-full bg-(--surface-3)">
        <motion.div animate={{ width: `${(step / (journey.length - 1)) * 100}%` }} className="h-full rounded-full bg-(--primary-solid)" initial={false} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} />
      </div>
      <div aria-label="Weeks" className="relative grid grid-cols-4" role="tablist">
        {journey.map((item, index) => {
          const ItemIcon = modules.find((module) => module.id === item.moduleId)!.icon;
          const reached = index <= step;
          return (
            <button
              aria-selected={index === step}
              className="group grid justify-items-center gap-1.5 rounded-lg px-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--primary-solid)"
              key={item.when}
              onClick={() => onChoose(index)}
              role="tab"
              type="button"
            >
              <span className={cn("grid size-9 place-items-center rounded-full border-2 transition-colors duration-300", reached ? "border-(--primary-solid) bg-(--primary-solid) text-(--on-primary)" : "border-(--line-strong) bg-(--surface) text-(--text-subtle) group-hover:border-(--primary-soft-line)")}>
                <ItemIcon size={15} />
              </span>
              <span className={cn("text-[12.5px] font-bold transition-colors duration-300 sm:text-sm", index === step ? "text-(--text)" : "text-(--text-subtle)")}>{item.when}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function JourneySection() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovering, setHovering] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const inView = useInView(boxRef, { amount: 0.5 });
  const reduced = useReducedMotion();
  const current = journey[step];
  const details = modules.find((item) => item.id === current.moduleId)!;
  const Icon = details.icon;
  const running = playing && inView && !hovering && !reduced;

  // Steps through the weeks on its own while it's on screen. Hovering or choosing a week pauses it.
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setStep((value) => (value + 1) % journey.length), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [running, step]);

  function choose(index: number) {
    setPlaying(false);
    setStep((index + journey.length) % journey.length);
  }

  return (
    <section aria-labelledby="journey-title" className="relative border-y border-(--line) bg-(--surface)/70 py-24 backdrop-blur-[2px] sm:py-32" id="case-study">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          description="Tutorials rarely prove what you can do, courses only go one way, and code alone comes without guidance. Skill-Verse was built for the gap between them."
          eyebrow="Why this matters"
          id="journey-title"
          title="Degrees prove theory. Employers hire capability."
        />
        <GapStats />

        <div className="mt-20 lg:mt-28">
          <SectionHeading eyebrow="Case study: an example learner" id="journey-example" title="Ten weeks. Four modules. One profile." />

          <Reveal className="mt-10">
            <div className="grid items-start gap-5 lg:grid-cols-[18rem_minmax(0,1fr)]" onPointerEnter={() => setHovering(true)} onPointerLeave={() => setHovering(false)} ref={boxRef}>
              <ScoreCard step={step} />

              <div className="rounded-2xl border border-(--line) bg-(--bg) p-4 shadow-(--shadow-sm) sm:p-6">
                <WeekTrack onChoose={choose} step={step} />

                <div className="relative mt-6 min-h-52 overflow-hidden sm:min-h-40" role="tabpanel">
                  <AnimatePresence initial={false} mode="wait">
                    <motion.div animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} initial={{ opacity: 0, x: 16 }} key={step} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
                      <p className="flex items-center gap-2.5 text-sm font-bold text-(--primary-text)">
                        <span className="grid size-8 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)"><Icon size={16} /></span>
                        {current.when} · {details.label}
                      </p>
                      <h3 className="mt-3 font-heading text-[clamp(1.4rem,2.4vw,1.85rem)] leading-tight font-extrabold tracking-[-0.02em]">{current.title}</h3>
                      <p className="mt-2 max-w-2xl text-[16px] leading-relaxed text-(--text-muted)">{current.body}</p>
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-(--line) pt-4">
                  <div className="flex items-center gap-1.5">
                    <button aria-label="Previous week" className="grid size-9 place-items-center rounded-lg border border-(--line) transition-colors hover:bg-(--surface-2)" onClick={() => choose(step - 1)} type="button"><ChevronLeft size={17} /></button>
                    <button aria-label="Next week" className="grid size-9 place-items-center rounded-lg border border-(--line) transition-colors hover:bg-(--surface-2)" onClick={() => choose(step + 1)} type="button"><ChevronRight size={17} /></button>
                  </div>
                  {!reduced && (
                    <button className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-(--text-muted) hover:text-(--text)" onClick={() => setPlaying((value) => !value)} type="button">
                      {playing ? <Pause size={14} /> : <Play size={14} />} {playing ? "Pause" : "Play"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </Reveal>
        </div>

        <p className="mt-8 text-center text-[13px] text-(--text-subtle)">
          This journey is an illustration of how the modules fit together. Names, timings and scores are examples.
        </p>
      </div>
    </section>
  );
}
