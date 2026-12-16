"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";
import { useShellTitle } from "@/shared/platform/shell-chrome";

/**
 * The page title, with an optional line above it and actions on the right.
 * On phones it behaves like an app: the title isn't repeated when the top bar already shows it,
 * the supporting line is hidden, and buttons get smaller and sit beside or under it.
 */
export function PageTitle({ eyebrow, title, description, actions, phoneActions = true }: { eyebrow?: ReactNode; title: string; description: string; actions?: ReactNode; /** False hides the buttons on phones, when the page offers them elsewhere. */ phoneActions?: boolean }) {
  const repeatsTopBar = useShellTitle() === title;
  const showActionsOnPhone = Boolean(actions) && phoneActions;
  return (
    <header className={cn("mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-3 sm:mb-5 sm:items-end sm:gap-4", repeatsTopBar && !eyebrow && !showActionsOnPhone && "max-sm:hidden")}>
      <div className="min-w-0">
        {eyebrow && <p className="mb-0.5 text-xs font-semibold text-(--text-muted) sm:mb-1 sm:text-[13px]">{eyebrow}</p>}
        <h1 className={cn("font-heading text-[1.35rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[1.75rem]", repeatsTopBar && "max-sm:sr-only")}>{title}</h1>
        <p className="mt-0.5 text-sm text-(--text-muted) max-sm:hidden">{description}</p>
      </div>
      {actions && (
        <div className={cn("flex gap-2 max-sm:has-[>*+*]:w-full max-sm:has-[>*+*]:[&>*]:flex-1 max-sm:[&_[data-slot=button]]:h-10 max-sm:[&_[data-slot=button]]:px-3 max-sm:[&_[data-slot=button]]:text-sm", repeatsTopBar ? "max-sm:w-full max-sm:[&>*]:flex-1" : "max-sm:ml-auto", !phoneActions && "max-sm:hidden")}>
          {actions}
        </div>
      )}
    </header>
  );
}

/** A white card with an optional title row. */
export function Panel({ title, description, action, href, className, children, ...props }: { title?: string; description?: string; action?: ReactNode; href?: string } & ComponentProps<"section">) {
  return (
    <section className={cn("relative rounded-xl border border-(--line) bg-(--surface) p-4 shadow-(--shadow-sm) sm:p-6", href && "card-interactive", className)} {...props}>
      {title && (
        <div className="mb-3 flex items-start justify-between gap-3 sm:mb-4">
          <div>
            <h2 className="font-heading text-base font-semibold sm:text-lg">
              {/* With a link, the whole panel opens its page: the link's hit area covers the panel. */}
              {href ? <Link className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-(--primary-solid)" href={href}>{title}</Link> : title}
            </h2>
            {description && <p className="text-sm text-(--text-muted) max-sm:hidden">{description}</p>}
          </div>
          {action && <div className="relative z-10">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/** One number with what it means, and an icon in a soft tile. */
export function StatTile({ label, value, note, icon: Icon, href }: { label: string; value: ReactNode; note: string; icon: LucideIcon; href?: string }) {
  const className = "block rounded-xl border border-(--line) bg-(--surface) p-3.5 shadow-(--shadow-sm) sm:p-5";
  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-semibold text-(--text-muted) sm:text-sm">{label}</p>
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft) sm:size-9 sm:rounded-xl"><Icon className="size-3.5 sm:size-[17px]" /></span>
      </div>
      <p className="mt-1 font-heading text-2xl font-semibold tabular-nums sm:text-3xl">{value}</p>
      <p className="mt-0.5 line-clamp-1 text-xs text-(--text-muted) sm:mt-1 sm:line-clamp-none sm:text-[13px]">{note}</p>
    </>
  );
  // With a link, the tile opens the page behind its number.
  return href ? (
    <Link className={cn(className, "card-interactive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary-solid)")} href={href}>{content}</Link>
  ) : (
    <div className={className}>{content}</div>
  );
}

/** A soft square with the skill's short name, like "Ps" or "CSS". */
export function SkillTile({ name, size = 48 }: { name: string; size?: number }) {
  const words = name.replace(/[^\p{L}\p{N}+# ]/gu, " ").split(/\s+/).filter(Boolean);
  const short = name.length <= 4 ? name : words.length > 1 ? words.slice(0, 2).map((word) => word[0]).join("") : name.slice(0, 2);
  return (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-xl bg-(--primary-soft) font-heading font-semibold text-(--on-primary-soft)" style={{ height: size, width: size, fontSize: size * (short.length > 2 ? 0.3 : 0.38) }}>
      {short.length <= 4 ? short : short.slice(0, 2)}
    </span>
  );
}

/** A small rounded label. */
export function Chip({ tone = "brand", children }: { tone?: "brand" | "neutral" | "success"; children: ReactNode }) {
  const tones = { brand: "bg-(--primary-soft) text-(--on-primary-soft)", neutral: "bg-(--surface-2) text-(--text-muted)", success: "bg-(--success-soft) text-(--success)" };
  return <span className={cn("inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>;
}

/** The filter row: one line on wide screens, so results start high on the page. */
/** The filter row on top of a list. `sticky` keeps it under the header while the list scrolls. */
export function FilterBar({ children, sticky = false }: { children: ReactNode; sticky?: boolean }) {
  return (
    <div className={cn("mb-5 flex flex-col gap-2 md:flex-row md:items-center", sticky && "sticky top-14 z-20 -mx-3.5 bg-(--page-cool) px-3.5 py-3 sm:top-16 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8")}>
      {children}
    </div>
  );
}

/** Rating that says "New" instead of 0.0 until someone has been rated. */
export function RatingText({ rating, sessions }: { rating: number; sessions: number }) {
  if (!rating) return <span className="text-[13px] font-semibold text-(--text-muted)">New member</span>;
  return (
    <span className="text-[13px] text-(--text-muted)">
      <span className="font-semibold text-(--warning)">★</span> {rating.toFixed(1)} · {sessions} {sessions === 1 ? "session" : "sessions"}
    </span>
  );
}

/*
 * Member-app versions of the common page parts, in the new design. They keep the same
 * names and props as components/app-ui/primitives, so a page switches by changing its
 * import. The admin panel keeps the originals.
 */

/** A page heading. Same as PageTitle, with the old name. */
export const PageHeader = PageTitle;

/** A white card with no padding, for lists and tables. */
export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("min-w-0 rounded-xl border border-(--line) bg-(--surface) shadow-(--shadow-sm)", className)} {...props} />;
}

/** A card's title row, with a line under it. */
export function CardHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--line) px-4 py-3 sm:px-6 sm:py-4">
      <div className="min-w-0">
        <h2 className="font-heading text-base font-semibold sm:text-lg">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-(--text-muted) max-sm:text-[13px]">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

/** A number tile. Same as StatTile, with the old name and props. */
export function StatCard({ label, value, note, icon }: { label: string; value: number; note: string; icon: LucideIcon; tone?: "danger" }) {
  return <StatTile icon={icon} label={label} note={note} value={value.toLocaleString()} />;
}

/**
 * Quick filters above a list, like All, Teaching and Learning. The chosen one is filled
 * in ink-blue.
 */
export function FilterTabs<T extends string>({ tabs, value, onChange, label }: { id?: string; tabs: readonly T[] | T[]; value: T; onChange: (value: T) => void; label: string }) {
  return (
    <div aria-label={label} className="inline-flex max-w-full gap-1.5 overflow-x-auto [scrollbar-width:none]" role="tablist">
      {tabs.map((tab) => {
        const active = value === tab;
        return (
          <button
            aria-selected={active}
            className={cn(
              "relative h-9 shrink-0 rounded-lg border px-3.5 text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary-solid)",
              active ? "border-(--primary-solid) bg-(--primary-solid) text-(--on-primary) shadow-(--shadow-sm)" : "border-(--line) bg-(--surface) text-(--text-muted) hover:border-(--line-strong) hover:text-(--text)",
            )}
            key={tab}
            onClick={() => onChange(tab)}
            role="tab"
            type="button"
          >
            {tab}
          </button>
        );
      })}
    </div>
  );
}
