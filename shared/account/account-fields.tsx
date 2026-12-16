"use client";

import { ChevronRight, type LucideIcon } from "lucide-react";
import { type ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export const errorText = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong. Please try again.");

export function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="grid content-start gap-1.5">
      <Label className="text-sm font-semibold" htmlFor={id}>{label}</Label>
      {children}
      {hint && <small className="text-xs text-(--text-subtle)">{hint}</small>}
    </div>
  );
}

export function ToggleRow({ title, text, checked, onChange }: { title: string; text: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4">
      <span className="grid min-w-0">
        <strong className="text-sm font-semibold">{title}</strong>
        <small className="text-[13px] text-(--text-muted)">{text}</small>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

export function OptionRow({ icon: Icon, title, text, onClick, disabled }: { icon: LucideIcon; title: string; text: string; onClick: () => void; disabled?: boolean }) {
  return (
    <li>
      <button
        className="group flex w-full items-center gap-3.5 px-5 py-4 text-left transition-colors duration-150 hover:bg-(--surface-2) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--primary-solid) disabled:pointer-events-none disabled:opacity-60"
        disabled={disabled}
        onClick={onClick}
        type="button"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">
          <Icon size={17} />
        </span>
        <span className="grid min-w-0 flex-1">
          <strong className="text-sm font-semibold">{title}</strong>
          <small className="text-[13px] text-(--text-muted)">{text}</small>
        </span>
        <ChevronRight className="shrink-0 text-(--text-subtle) transition-transform duration-200 group-hover:translate-x-0.5" size={16} />
      </button>
    </li>
  );
}
