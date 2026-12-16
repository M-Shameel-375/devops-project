"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { Brand } from "@/components/shared/brand";
import { type AuthScreen } from "@/shared/auth/types";
import { GoalPicker, ModuleExplorer, PasswordCheck, RecoveryTracker, RetryJourney, VerifyJourney } from "./aside-panels";

const PANELS: Record<AuthScreen, () => React.JSX.Element> = {
  login: ModuleExplorer,
  signup: GoalPicker,
  "forgot-password": RecoveryTracker,
  "reset-password": PasswordCheck,
  "signup-success": VerifyJourney,
  error: RetryJourney,
};

export function AuthAside({ screen }: { screen: AuthScreen }) {
  const Panel = PANELS[screen];

  return (
    <aside className="sticky top-0 hidden h-svh flex-col overflow-y-auto border-r border-(--line) bg-(--panel-bg) p-8 lg:flex xl:p-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--line-strong)_1px,transparent_1px)] bg-size-[30px_30px] opacity-30"
      />

      <div className="relative flex items-center justify-between gap-4">
        <Link aria-label="Skill-Verse home" className="rounded-lg" href="/">
          <Brand />
        </Link>
        <Link
          className="group inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-(--text-muted) transition-colors duration-150 hover:text-(--text)"
          href="/"
        >
          <ArrowLeft className="transition-transform duration-200 group-hover:-translate-x-0.5" size={15} />
          Back to home
        </Link>
      </div>

      <div className="relative my-auto w-full max-w-lg animate-in py-8 duration-500 fade-in slide-in-from-bottom-2" key={screen}>
        <Panel />
      </div>
    </aside>
  );
}
