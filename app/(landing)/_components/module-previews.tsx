"use client";

import { Check, Circle, MessageCircle, Play, Video } from "lucide-react";
import { motion } from "motion/react";
import { useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";
import type { ModuleId } from "../landing-data";

const FRAME = "grid gap-3 rounded-xl border border-(--line) bg-(--bg-subtle) p-4 shadow-(--shadow-md) sm:p-5";
const TAG = "shrink-0 rounded-md bg-(--primary-soft) px-2 py-1 text-[11px] font-bold text-(--on-primary-soft)";

function Hint({ children }: { children: ReactNode }) {
  return <small className="text-xs text-(--text-muted)">{children}</small>;
}

function SwapPreview() {
  const [joined, setJoined] = useState(false);

  return (
    <div className={FRAME}>
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-(--accent-2-soft) text-xs font-extrabold text-(--on-accent-2-soft)">
          SK
        </span>
        <p className="grid min-w-0 flex-1">
          <strong className="text-sm font-bold">React for Python</strong>
          <Hint>Example session, 45 minutes</Hint>
        </p>
        <b className={TAG}>Full match</b>
      </div>
      <motion.p
        animate={{ opacity: 1, x: 0 }}
        className="w-fit max-w-[88%] rounded-lg rounded-bl-sm border border-(--line) bg-(--surface) px-3.5 py-2.5 text-sm"
        initial={{ opacity: 0, x: -14 }}
        transition={{ delay: 0.15 }}
      >
        Can we start with components today?
      </motion.p>
      <motion.p
        animate={{ opacity: 1, x: 0 }}
        className="w-fit max-w-[88%] justify-self-end rounded-lg rounded-br-sm bg-(--primary-solid) px-3.5 py-2.5 text-sm text-(--on-primary)"
        initial={{ opacity: 0, x: 14 }}
        transition={{ delay: 0.4 }}
      >
        Yes. Then you can show me Python functions.
      </motion.p>
      <div className="grid grid-cols-2 gap-2">
        <span className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-(--line) bg-(--surface) text-[13px] font-bold">
          <MessageCircle size={15} /> Chat
        </span>
        <button
          aria-pressed={joined}
          className={cn(
            "flex h-10 items-center justify-center gap-1.5 rounded-lg text-[13px] font-bold transition duration-200 hover:-translate-y-0.5",
            joined ? "bg-(--success-soft) text-(--success)" : "bg-(--primary-solid) text-(--on-primary)",
          )}
          onClick={() => setJoined((value) => !value)}
          type="button"
        >
          {joined ? <Check size={15} /> : <Video size={15} />}
          {joined ? "In the call" : "Join call"}
        </button>
      </div>
    </div>
  );
}

const LESSONS = [
  { name: "Section 1: Basics", tag: "Free preview" },
  { name: "Section 2: Components", tag: "Enrolled" },
  { name: "Section 3: State", tag: "Enrolled" },
];

function MentorPreview() {
  const [lesson, setLesson] = useState(0);

  return (
    <div className={FRAME}>
      <div className="relative grid aspect-[16/7] place-items-center overflow-hidden rounded-lg bg-linear-to-br from-(--deep) to-(--deep-2) text-(--on-deep)">
        <span className="grid size-12 place-items-center rounded-lg bg-(--deep-surface) backdrop-blur-sm">
          <Play size={20} />
        </span>
        <small className="absolute bottom-2.5 left-3 text-xs font-semibold text-(--on-deep-muted)">
          {LESSONS[lesson].name}
        </small>
      </div>
      {LESSONS.map(({ name, tag }, index) => (
        <button
          aria-pressed={lesson === index}
          className={cn(
            "flex h-11 items-center justify-between gap-2 rounded-lg border px-3 text-left text-[13.5px] font-semibold transition duration-200 hover:translate-x-1",
            lesson === index
              ? "border-(--primary-soft-line) bg-(--primary-soft) text-(--on-primary-soft)"
              : "border-(--line) bg-(--surface)",
          )}
          key={name}
          onClick={() => setLesson(index)}
          type="button"
        >
          {name}
          <b className={TAG}>{tag}</b>
        </button>
      ))}
    </div>
  );
}

const CHECKLIST = ["Plan the API", "Build the login page", "Connect the database", "Ship the first release"];

function ProjectsPreview() {
  const [done, setDone] = useState([true, true, false, false]);
  const progress = Math.round((done.filter(Boolean).length / done.length) * 100);

  return (
    <div className={FRAME}>
      <div className="grid gap-2">
        <p className="flex items-center justify-between">
          <strong className="text-sm font-bold">Team project</strong>
          <Hint>{progress}% complete</Hint>
        </p>
        <div className="h-2 overflow-hidden rounded-full bg-(--surface-3)">
          <motion.div
            animate={{ width: `${progress}%` }}
            className="h-full rounded-full bg-(--primary-solid)"
            initial={false}
            transition={{ type: "spring", stiffness: 120, damping: 20 }}
          />
        </div>
      </div>
      {CHECKLIST.map((item, index) => (
        <button
          aria-pressed={done[index]}
          className={cn(
            "flex h-11 items-center gap-2.5 rounded-lg border px-3 text-left text-[13.5px] font-semibold transition duration-200 hover:translate-x-1",
            done[index]
              ? "border-(--primary-soft-line) bg-(--primary-soft) text-(--on-primary-soft)"
              : "border-(--line) bg-(--surface)",
          )}
          key={item}
          onClick={() => setDone((current) => current.map((value, i) => (i === index ? !value : value)))}
          type="button"
        >
          {done[index] ? <Check size={15} /> : <Circle size={15} />}
          {item}
        </button>
      ))}
      <Hint>Tap an item to update the team&apos;s progress.</Hint>
    </div>
  );
}

const OPTIONS = ["A list of elements", "A reusable piece of UI", "A database table"];
const CORRECT = OPTIONS[1];

function AiPreview() {
  const [answer, setAnswer] = useState<string | null>(null);

  return (
    <div className={FRAME}>
      <Hint>Quick quiz</Hint>
      <strong className="text-[15px] font-bold">What is a React component?</strong>
      {OPTIONS.map((option) => {
        const picked = answer === option;
        const right = picked && option === CORRECT;
        const wrong = picked && option !== CORRECT;

        return (
          <button
            className={cn(
              "flex h-11 items-center rounded-lg border px-3 text-left text-[13.5px] font-semibold transition duration-200 hover:translate-x-1",
              right && "border-(--success-line) bg-(--success-soft) text-(--success)",
              wrong && "border-(--danger-line) bg-(--danger-soft) text-(--danger)",
              !picked && "border-(--line) bg-(--surface)",
            )}
            key={option}
            onClick={() => setAnswer(option)}
            type="button"
          >
            {option}
          </button>
        );
      })}
      <p aria-live="polite" className="text-xs text-(--text-muted)">
        {answer === null && "Choose an answer to get feedback from the tutor."}
        {answer === CORRECT && "Correct. Components let you reuse UI across a page."}
        {answer !== null && answer !== CORRECT && "Not quite. Components are about the interface. Try again."}
      </p>
    </div>
  );
}

export const modulePreviews: Record<ModuleId, () => ReactNode> = {
  swap: SwapPreview,
  mentor: MentorPreview,
  projects: ProjectsPreview,
  ai: AiPreview,
};
