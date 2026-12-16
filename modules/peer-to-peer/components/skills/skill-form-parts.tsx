"use client";

import { ArrowLeftRight, Check, GraduationCap, Lightbulb, Sparkles } from "lucide-react";
import { type ReactNode } from "react";

import { Badge } from "@/components/app-ui/primitives";
import { labelFor, listingStrength, POST_LANGUAGES, SESSION_FORMATS, SESSION_LENGTHS, SKILL_LEVELS, type SkillDetails, type SkillType } from "@/modules/peer-to-peer/lib/skills";
import { Card } from "@/shared/ui/page-parts";

/** One numbered step of the form, as its own card. */
export function Step({ number, title, hint, children, footer }: { number?: number; title: string; hint?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <section className="rounded-xl border border-(--line) bg-(--surface) shadow-(--shadow-sm)">
      <div className="grid gap-4 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          {number && <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-[13px] font-semibold text-(--on-primary-soft)">{number}</span>}
          <div className="min-w-0">
            <h2 className="font-heading text-lg leading-7 font-semibold text-(--on-primary-soft)">{title}</h2>
            {hint && <p className="mt-0.5 text-sm text-(--text-muted)">{hint}</p>}
          </div>
        </div>
        <div>{children}</div>
      </div>
      {footer}
    </section>
  );
}

export function Preview({ type, skillName, category, details, exchangeNames }: { type: SkillType; skillName: string; category?: string; details: SkillDetails; exchangeNames: string[] }) {
  const teaching = type === "teach";
  const { score, tips } = listingStrength(type, details);

  return (
    <div className="grid gap-3 lg:sticky lg:top-22">
      <section className="overflow-hidden rounded-xl border border-(--line) bg-(--surface) shadow-(--shadow-sm)">
        <h2 className="bg-(--primary-solid) px-5 py-4 font-heading text-lg font-semibold text-(--on-primary)">How it appears in Explore</h2>
        <div className="p-5">
        <div className="flex items-start justify-between gap-2">
          <span className="grid min-w-0">
            <small className="flex items-center gap-1 text-xs font-semibold text-(--text-subtle)">
              {teaching ? <Sparkles size={12} /> : <GraduationCap size={12} />} {teaching ? "Can teach" : "Wants to learn"}
            </small>
            <strong className="truncate font-heading text-[1.4rem] font-semibold">{skillName || "Your skill"}</strong>
            <small className="text-[13px] text-(--text-muted)">{category ?? "Category"}</small>
          </span>
          <Badge tone={teaching ? "primary" : "info"}>{teaching ? "Swap post" : "Request"}</Badge>
        </div>

        <div className="mt-3 rounded-xl bg-(--primary-soft) p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-(--text-subtle)"><ArrowLeftRight size={12} /> {teaching ? "Wants in return" : "Can teach in return"}</p>
          <p className="mt-1 text-[13px] font-semibold">
            {exchangeNames.length ? exchangeNames.join(", ") : details.openToAny ? "Open to anything" : <span className="font-normal text-(--text-subtle)">Not set yet</span>}
            {exchangeNames.length > 0 && details.openToAny && <span className="font-normal text-(--text-muted)">, or anything else</span>}
          </p>
        </div>

        <p className="mt-3 text-sm leading-5 wrap-anywhere text-(--text-muted)">{details.description.trim() || (teaching ? "Your description will appear here." : "Your learning goal will appear here.")}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Badge>{labelFor(SKILL_LEVELS, details.level)}</Badge>
          <Badge>{labelFor(SESSION_LENGTHS, String(details.sessionMinutes))}</Badge>
          <Badge>{labelFor(SESSION_FORMATS, details.format)}</Badge>
          {details.languages.map((language) => <Badge key={language}>{labelFor(POST_LANGUAGES, language)}</Badge>)}
        </div>
        </div>
      </section>

      <Card className="rounded-xl p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-heading text-lg font-semibold">Post strength</h2>
          <span className="font-heading text-2xl font-semibold text-(--primary-text) tabular-nums">{score}%</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-(--surface-3)">
          <span className="block h-full rounded-full bg-(--primary-solid) transition-[width] duration-500 ease-smooth" style={{ width: `${score}%` }} />
        </div>
        {tips.length > 0 ? (
          <ul className="mt-3 grid gap-2">
            {tips.map((tip) => <li className="flex items-start gap-2 text-[13px] text-(--text-muted)" key={tip}><Lightbulb className="mt-0.5 shrink-0 text-(--text-subtle)" size={14} /> {tip}</li>)}
          </ul>
        ) : (
          <p className="mt-3 flex items-center gap-2 text-[13px] text-(--text-muted)"><Check className="text-(--primary-text)" size={14} strokeWidth={3} /> Ready for matching.</p>
        )}
      </Card>
    </div>
  );
}
