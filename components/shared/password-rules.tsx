"use client";

import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

interface PasswordRulesProps {
  password: string;
}

const STRENGTH = ["Too weak", "Weak", "Fair", "Good", "Strong"];

export function getPasswordRules(password: string) {
  return [
    { text: "8+ characters", valid: password.length >= 8 },
    { text: "1 uppercase", valid: /[A-Z]/.test(password) },
    { text: "1 number", valid: /[0-9]/.test(password) },
    { text: "1 special character", valid: /[^A-Za-z0-9]/.test(password) },
  ];
}

export function PasswordRules({ password = "" }: PasswordRulesProps) {
  const rules = getPasswordRules(password);
  const score = rules.filter((rule) => rule.valid).length;

  // One indicator only: the checklist, with the strength word beside it.
  return (
    <div className="grid gap-1.5">
      <p className="flex items-center justify-between text-[13px]" role="status" aria-live="polite">
        <span className="text-(--text-muted)">Your password needs</span>
        {password && <span className={cn("font-semibold", score === 4 ? "text-(--success)" : score >= 2 ? "text-(--warning)" : "text-(--danger)")}>{STRENGTH[score]}</span>}
      </p>
      <ul className="grid gap-x-3 gap-y-1.5 min-[420px]:grid-cols-2">
        {rules.map((rule) => (
          <li
            className={cn(
              "flex items-center gap-1.5 text-[13px] transition-colors duration-150",
              rule.valid ? "text-(--text)" : "text-(--text-muted)",
            )}
            key={rule.text}
          >
            <i
              className={cn(
                "grid size-4 shrink-0 place-items-center rounded-full border transition-colors duration-150",
                rule.valid ? "border-(--success) bg-(--success) text-(--on-status)" : "border-(--line-strong) text-transparent",
              )}
            >
              <Check size={10} strokeWidth={3.5} />
            </i>
            {rule.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
