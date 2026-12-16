"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { AuthHeading } from "@/components/shared/auth-heading";
import { Brand } from "@/components/shared/brand";
import { AUTH_SCREEN_META, type AuthScreen } from "@/shared/auth/types";
import { AuthAside } from "./auth-aside";
import { AnimatedHeight } from "./animated-height";
import { AuthFlowProvider } from "./auth-flow-context";
import { AuthTabs } from "./auth-tabs";

const AUTH_SCREENS: AuthScreen[] = [
  "login",
  "signup",
  "forgot-password",
  "reset-password",
  "signup-success",
  "error",
];

function getAuthScreen(pathname: string | null): AuthScreen {
  const segment = pathname?.split("/").filter(Boolean).at(-1);

  if (segment && AUTH_SCREENS.includes(segment as AuthScreen)) {
    return segment as AuthScreen;
  }

  return "login";
}

export function AuthLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const screen = getAuthScreen(pathname);
  const meta = AUTH_SCREEN_META[screen];

  return (
    <AuthFlowProvider>
      <div className="relative grid min-h-svh bg-(--bg) text-(--text) lg:grid-cols-2">
        <AuthAside screen={screen} />

        <main className="flex min-w-0 flex-col items-center px-4 pt-4 pb-10 sm:px-8 lg:h-svh lg:overflow-y-auto lg:[scrollbar-gutter:stable]">
          <header className="flex w-full items-center border-b border-(--line) pb-3.5 lg:hidden">
            <Link aria-label="Skill-Verse home" className="rounded-lg" href="/">
              <Brand />
            </Link>
          </header>

          <div className="my-auto w-full max-w-md py-8">
            {(screen === "login" || screen === "signup") && <AuthTabs pathname={`/${screen}`} />}
            <AnimatedHeight>
              <div className="animate-in duration-300 fade-in" key={pathname}>
                <AuthHeading description={meta.description} title={meta.title} />
                {children}
              </div>
            </AnimatedHeight>
          </div>
        </main>
      </div>
    </AuthFlowProvider>
  );
}
