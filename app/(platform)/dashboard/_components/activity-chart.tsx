"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";
import type { Overview } from "./overview";
import { Panel } from "@/shared/ui/page-parts";

type Measure = "messages" | "sessions";

const shortDate = (value: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(value));

/** Eight weeks of messages or sessions, with this week highlighted. */
export function ActivityChart({ weeks }: { weeks: Overview["weeks"] }) {
  const [measure, setMeasure] = useState<Measure>("messages");
  const values = weeks.map((week) => week[measure]);
  const max = Math.max(1, ...values);
  const thisWeek = values.at(-1) ?? 0;
  const lastWeek = values.at(-2) ?? 0;
  const total = values.reduce((sum, value) => sum + value, 0);
  const change = thisWeek - lastWeek;
  const unit = measure === "messages" ? "messages" : "sessions";

  return (
    <Panel
      action={
        <div className="flex rounded-lg bg-(--surface-2) p-0.5" role="group" aria-label="What to show">
          {(["messages", "sessions"] as const).map((value) => (
            <button aria-pressed={measure === value} className={cn("rounded-md px-3 py-1 text-[13px] font-semibold capitalize transition-colors duration-150", measure === value ? "bg-(--surface) text-(--primary-text) shadow-(--shadow-sm)" : "text-(--text-muted)")} key={value} onClick={() => setMeasure(value)} type="button">
              {value}
            </button>
          ))}
        </div>
      }
      description="The last eight weeks"
      title="Activity"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <p>
          <span className="font-heading text-3xl font-semibold tabular-nums">{thisWeek}</span>
          <span className="ml-2 text-sm text-(--text-muted)">{unit} this week · {total} in eight weeks</span>
        </p>
        <p className="text-[13px] font-semibold text-(--primary-text)">
          {change === 0 ? "Same as last week" : `${Math.abs(change)} ${change > 0 ? "more" : "fewer"} than last week`}
        </p>
      </div>

      <div className="relative h-44">
        {/* Light guide lines at 0, half and the top. */}
        {/* The middle line only when its number is a whole one, so labels never repeat. */}
        {(max >= 2 && max % 2 === 0 ? [1, 0.5, 0] : [1, 0]).map((share) => (
          <div className="absolute inset-x-0 flex items-center gap-2" key={share} style={{ bottom: `calc(${share * 100}% * 0.86 + 1.5rem)` }}>
            <span className="w-6 text-right text-[11px] text-(--text-subtle) tabular-nums">{Math.round(max * share)}</span>
            <span className="h-px flex-1 bg-(--line)" />
          </div>
        ))}
        {total === 0 && <p className="absolute inset-x-8 top-1/3 text-center text-sm text-(--text-muted)">No {unit} yet. Activity shows here week by week.</p>}
        <ol className="absolute inset-0 left-8 flex items-end gap-2 pb-6 sm:gap-3">
          {weeks.map((week, index) => {
            const value = values[index];
            const current = index === weeks.length - 1;
            return (
              <li className="group relative flex h-full flex-1 flex-col justify-end" key={week.start} title={`${shortDate(week.start)}: ${value} ${unit}`}>
                {current && value > 0 && <span className="mb-1 text-center text-xs font-semibold text-(--primary-text) tabular-nums">{value}</span>}
                <span className={cn("mx-auto w-full max-w-10 rounded-t-[4px] transition-[height,background-color] duration-500", current ? "bg-(--primary-solid)" : "bg-(--primary-soft-line) group-hover:bg-(--primary-solid)")} style={{ height: `${(value / max) * 86}%`, minHeight: value ? 4 : 0 }} />
                <span className={cn("absolute -bottom-0.5 inset-x-0 translate-y-full text-center text-[11px] whitespace-nowrap", current ? "font-semibold text-(--primary-text)" : "text-(--text-subtle)")}>{current ? "This wk" : shortDate(week.start)}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </Panel>
  );
}
