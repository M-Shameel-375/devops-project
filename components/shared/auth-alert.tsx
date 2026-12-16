import { CheckCircle2, CircleAlert, Info, TriangleAlert } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

export type AuthAlertTone = "error" | "warning" | "success" | "info";

const TONES = {
  error: { icon: CircleAlert, className: "border-(--danger-line) bg-(--danger-soft) text-(--danger)" },
  warning: { icon: TriangleAlert, className: "border-(--warning-line) bg-(--warning-soft) text-(--warning)" },
  success: { icon: CheckCircle2, className: "border-(--success-line) bg-(--success-soft) text-(--success)" },
  info: { icon: Info, className: "border-(--info-line) bg-(--info-soft) text-(--info)" },
};

export interface AuthAlertProps {
  tone: AuthAlertTone;
  message: string;
  action?: { href: string; label: string };
}

export function AuthAlert({ tone, message, action }: AuthAlertProps) {
  const { icon: Icon, className } = TONES[tone];

  return (
    <div
      className={cn(
        "flex animate-in items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm leading-snug duration-200 fade-in slide-in-from-top-1",
        className,
      )}
      key={message}
      role={tone === "error" || tone === "warning" ? "alert" : "status"}
    >
      <Icon className="mt-px shrink-0" size={16} />
      <p className="min-w-0 wrap-anywhere">
        {message}
        {action && (
          <>
            {" "}
            <Link className="font-semibold underline underline-offset-2" href={action.href}>
              {action.label}
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
