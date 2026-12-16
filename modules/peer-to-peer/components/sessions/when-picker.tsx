"use client";

import { CalendarDays, Clock } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

import { cn } from "@/lib/utils";

const MINUTE = 60_000;
const DAYS_SHOWN = 14;
const TIMES = ["09:00", "12:00", "15:00", "18:00", "20:00", "21:30"];

export type WhenChoice = "soon" | "hour" | "tonight" | "tomorrow" | "custom";

const pad = (value: number) => String(value).padStart(2, "0");
const dateValue = (time: Date) => `${time.getFullYear()}-${pad(time.getMonth() + 1)}-${pad(time.getDate())}`;
const timeValue = (time: Date) => `${pad(time.getHours())}:${pad(time.getMinutes())}`;
const atMinute = (time: number) => Math.ceil(time / MINUTE) * MINUTE;

/** Tonight at 8 pm, or 9:30 pm if it's already past 7. */
function tonight(now: number) {
  const time = new Date(now);
  time.setHours(time.getHours() >= 19 ? 21 : 20, time.getHours() >= 19 ? 30 : 0, 0, 0);
  return time.getTime();
}

/** The time a quick choice stands for, from now. "In 1 hour" at 11:53 is 12:53. */
export function timeFor(choice: Exclude<WhenChoice, "custom">, now = Date.now()) {
  if (choice === "soon") return atMinute(now + 10 * MINUTE);
  if (choice === "hour") return atMinute(now + 60 * MINUTE);
  if (choice === "tonight") return tonight(now);
  return atMinute(now + 24 * 60 * MINUTE);
}

const CHOICES: { value: WhenChoice; label: string }[] = [
  { value: "soon", label: "In 10 min" },
  { value: "hour", label: "In 1 hour" },
  { value: "tonight", label: "Tonight" },
  { value: "tomorrow", label: "Tomorrow" },
  { value: "custom", label: "Custom" },
];

const dayName = new Intl.DateTimeFormat("en-GB", { weekday: "short" });
const dayNumber = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const fullTime = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true });

/** "in 10 min", "in 3 hours", "in 2 days". */
function fromNow(time: number, now: number) {
  const minutes = Math.round((time - now) / MINUTE);
  if (minutes < 60) return `in ${Math.max(minutes, 1)} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `in ${hours} ${hours === 1 ? "hour" : "hours"}`;
  const days = Math.round(hours / 24);
  return `in ${days} ${days === 1 ? "day" : "days"}`;
}

interface WhenPickerProps {
  value: number;
  choice: WhenChoice;
  onChange: (value: number, choice: WhenChoice) => void;
}

/**
 * When the session starts: one tap for the usual choices, or Custom for a day strip and a time.
 * It starts on "In 10 min", so the default is never a random hour.
 */
export function WhenPicker({ value, choice, onChange }: WhenPickerProps) {
  const [now] = useState(() => Date.now());
  const days = Array.from({ length: DAYS_SHOWN }, (_, index) => {
    const day = new Date(now);
    day.setDate(day.getDate() + index);
    return day;
  });
  const selected = new Date(value);

  function setDay(day: Date) {
    const next = new Date(day);
    next.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
    onChange(next.getTime(), "custom");
  }

  function setTime(text: string) {
    const [hours, minutes] = text.split(":").map(Number);
    if (Number.isNaN(hours) || Number.isNaN(minutes)) return;
    const next = new Date(value);
    next.setHours(hours, minutes, 0, 0);
    onChange(next.getTime(), "custom");
  }

  function setDate(text: string) {
    const [year, month, date] = text.split("-").map(Number);
    if (!year || !month || !date) return;
    const next = new Date(value);
    next.setFullYear(year, month - 1, date);
    onChange(next.getTime(), "custom");
  }

  return (
    <div className="grid gap-3">
      <div aria-label="When" className="flex flex-wrap gap-1.5" role="radiogroup">
        {CHOICES.map((item) => (
          <button
            aria-checked={choice === item.value}
            className={cn(
              "h-9 rounded-full border px-3.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary-solid)",
              choice === item.value ? "border-(--primary-solid) bg-(--primary-solid) text-(--on-primary)" : "border-(--line) bg-(--surface) hover:border-(--primary-soft-line) hover:bg-(--primary-soft)",
            )}
            key={item.value}
            onClick={() => onChange(item.value === "custom" ? value : timeFor(item.value), item.value)}
            role="radio"
            type="button"
          >
            {item.label}
          </button>
        ))}
      </div>

      <AnimatePresence initial={false}>
        {choice === "custom" && (
          <motion.div animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}>
            <div className="grid gap-3 rounded-xl border border-(--line) bg-(--surface-2) p-3">
              <div className="-mx-1 flex snap-x gap-1.5 overflow-x-auto px-1 pb-1">
                {days.map((day, index) => {
                  const active = dateValue(day) === dateValue(selected);
                  return (
                    <button
                      aria-pressed={active}
                      className={cn("grid w-14 shrink-0 snap-start justify-items-center rounded-xl border py-2 transition-colors duration-150", active ? "border-(--primary-solid) bg-(--primary-solid) text-(--on-primary)" : "border-(--line) bg-(--surface) hover:border-(--primary-soft-line)")}
                      key={day.toDateString()}
                      onClick={() => setDay(day)}
                      type="button"
                    >
                      <span className={cn("text-[11px] font-semibold", active ? "opacity-90" : "text-(--text-muted)")}>{index === 0 ? "Today" : dayName.format(day)}</span>
                      <span className="font-heading text-base font-semibold">{day.getDate()}</span>
                      <span className={cn("text-[11px]", active ? "opacity-80" : "text-(--text-subtle)")}>{dayNumber.format(day).split(" ")[1]}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {TIMES.map((time) => (
                  <button
                    aria-pressed={timeValue(selected) === time}
                    className={cn("h-8 rounded-lg border px-2.5 text-[13px] font-semibold tabular-nums transition-colors duration-150", timeValue(selected) === time ? "border-(--primary-solid) bg-(--primary-soft) text-(--on-primary-soft)" : "border-(--line) bg-(--surface) hover:border-(--primary-soft-line)")}
                    key={time}
                    onClick={() => setTime(time)}
                    type="button"
                  >
                    {time}
                  </button>
                ))}
                <label className="ml-auto flex h-8 items-center gap-1.5 rounded-lg border border-(--line) bg-(--surface) px-2 text-[13px] focus-within:ring-2 focus-within:ring-(--primary-solid)">
                  <Clock className="text-(--text-subtle)" size={14} />
                  <span className="sr-only">Exact time</span>
                  <input className="bg-transparent tabular-nums outline-none" onChange={(event) => setTime(event.target.value)} type="time" value={timeValue(selected)} />
                </label>
                <label className="flex h-8 items-center gap-1.5 rounded-lg border border-(--line) bg-(--surface) px-2 text-[13px] focus-within:ring-2 focus-within:ring-(--primary-solid)">
                  <CalendarDays className="text-(--text-subtle)" size={14} />
                  <span className="sr-only">Another date</span>
                  <input className="bg-transparent outline-none" min={dateValue(new Date(now))} onChange={(event) => setDate(event.target.value)} type="date" value={dateValue(selected)} />
                </label>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="flex items-center gap-2 rounded-xl bg-(--primary-soft) px-3 py-2 text-sm text-(--on-primary-soft)">
        <CalendarDays className="shrink-0" size={15} />
        <span><strong className="font-semibold">{fullTime.format(selected)}</strong> · {value > now ? fromNow(value, now) : "this time has passed"}</span>
      </p>
    </div>
  );
}

/** Session lengths as one row of chips. */
export function LengthChips({ options, value, onChange, format }: { options: readonly number[]; value: number; onChange: (value: number) => void; format: (minutes: number) => string }) {
  return (
    <div aria-label="Length" className="flex flex-wrap gap-1.5" role="radiogroup">
      {options.map((minutes) => (
        <button
          aria-checked={value === minutes}
          className={cn("h-9 rounded-lg border px-3 text-sm font-semibold transition-colors duration-150", value === minutes ? "border-(--primary-solid) bg-(--primary-soft) text-(--on-primary-soft)" : "border-(--line) bg-(--surface) hover:border-(--primary-soft-line)")}
          key={minutes}
          onClick={() => onChange(minutes)}
          role="radio"
          type="button"
        >
          {format(minutes)}
        </button>
      ))}
    </div>
  );
}
