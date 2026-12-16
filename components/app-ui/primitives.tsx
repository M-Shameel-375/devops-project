"use client";

import { FlaskConical, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

import { isLocalImage } from "@/lib/image-src";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return (
    <header className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-5 sm:gap-4">
      <div className="min-w-0">
        {/* On phones the top bar already shows the page name, so the title stays smaller. */}
        <h1 className="font-heading text-[1.35rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[1.75rem]">{title}</h1>
        <p className="mt-0.5 hidden text-sm text-(--text-muted) sm:block">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("min-w-0 rounded-xl border border-(--line) bg-(--surface) shadow-(--shadow-sm)", className)} {...props} />;
}

export function CardHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--line) px-5 py-4">
      <div className="min-w-0">
        <h2 className="font-heading text-base font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-(--text-muted)">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export function StatCard({ label, value, note, icon: Icon, tone, href }: { label: string; value: number; note: string; icon: LucideIcon; tone?: "danger"; href?: string }) {
  const className = "block rounded-xl border border-(--line) bg-(--surface) p-3.5 shadow-(--shadow-sm) sm:p-5";
  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="truncate text-[13px] font-medium text-(--text-muted) sm:text-sm">{label}</p>
        <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg sm:size-9", tone === "danger" ? "bg-(--danger-soft) text-(--danger)" : "bg-(--primary-soft) text-(--on-primary-soft)")}>
          <Icon className="size-3.5 sm:size-[17px]" />
        </span>
      </div>
      <p className="mt-1 font-heading text-2xl font-semibold tabular-nums sm:text-3xl">{value.toLocaleString()}</p>
      {/* Phones show stats two to a row, so the note stays for wider screens. */}
      <p className="mt-1 hidden text-[13px] text-(--text-muted) sm:block">{note}</p>
    </>
  );
  // With a link, the tile opens the page behind its number.
  return href ? (
    <Link className={cn(className, "card-interactive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary-solid)")} href={href}>{content}</Link>
  ) : (
    <article className={className}>{content}</article>
  );
}

const BADGE_TONES = {
  success: "border-(--success-line) bg-(--success-soft) text-(--success)",
  danger: "border-(--danger-line) bg-(--danger-soft) text-(--danger)",
  warning: "border-(--warning-line) bg-(--warning-soft) text-(--warning)",
  info: "border-(--info-line) bg-(--info-soft) text-(--info)",
  primary: "border-(--primary-soft-line) bg-(--primary-soft) text-(--on-primary-soft)",
  neutral: "border-(--line) bg-(--surface-2) text-(--text-muted)",
};

export function Badge({ tone = "neutral", children }: { tone?: keyof typeof BADGE_TONES; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap", BADGE_TONES[tone])}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={status === "Suspended" ? "danger" : status === "Pending" ? "warning" : "success"}>{status}</Badge>;
}

export function Avatar({ url, initials, size = "md" }: { url: string | null; initials: string; size?: "sm" | "md" | "lg" }) {
  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-lg bg-(--primary-soft) font-semibold text-(--on-primary-soft)",
        size === "lg" ? "size-16 text-lg" : size === "sm" ? "size-8 text-[11px]" : "size-9 text-xs",
      )}
    >
      {url ? <Image alt="" className="object-cover" fill sizes="64px" src={url} unoptimized={isLocalImage(url)} /> : initials}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <div className="grid animate-in justify-items-center gap-1 px-4 py-12 text-center duration-200 fade-in">
      <Icon className="mb-1.5 text-(--text-subtle)" size={22} />
      <strong className="text-base font-semibold">{title}</strong>
      <p className="text-sm text-(--text-muted)">{text}</p>
    </div>
  );
}

export function RowsSkeleton({ rows = 5, label }: { rows?: number; label: string }) {
  return (
    <div aria-label={label} className="grid animate-pulse gap-2.5 p-4" role="status">
      {Array.from({ length: rows }, (_, index) => (
        <span className="h-11 rounded-lg bg-(--surface-3)" key={index} />
      ))}
    </div>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <p className="m-4 animate-in rounded-lg border border-(--danger-line) bg-(--danger-soft) px-3.5 py-3 text-sm text-(--danger) duration-200 fade-in" role="alert">
      {message}
    </p>
  );
}

/** Marks a page that shows example records until its backend is connected. */
export function SampleNote({ children }: { children?: ReactNode }) {
  return (
    <p className="mb-4 flex items-center gap-2.5 rounded-lg border border-(--warning-line) bg-(--warning-soft) px-3.5 py-2.5 text-sm text-(--warning)">
      <FlaskConical className="shrink-0" size={16} />
      <span>
        <strong className="font-semibold">Sample data.</strong> {children ?? "Real records will appear here once this page's backend is connected."}
      </span>
    </p>
  );
}

export function SegmentedTabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  id?: string;
  tabs: readonly T[] | T[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div aria-label={label} className="inline-flex max-w-full gap-1.5 overflow-x-auto [scrollbar-width:none]" role="tablist">
      {tabs.map((tab) => (
        <button
          aria-selected={value === tab}
          className={cn(
            "h-9 shrink-0 rounded-lg border px-3.5 text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary-solid)",
            value === tab ? "border-(--primary-solid) bg-(--primary-solid) text-(--on-primary) shadow-(--shadow-sm)" : "border-(--line) bg-(--surface) text-(--text-muted) hover:border-(--line-strong) hover:text-(--text)",
          )}
          key={tab}
          onClick={() => onChange(tab)}
          role="tab"
          type="button"
        >
          {tab}
        </button>
      ))}
    </div>
  );
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(value));
}
