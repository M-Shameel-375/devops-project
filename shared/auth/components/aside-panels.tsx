"use client";

import { Check, LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";

import { getPasswordRules } from "@/components/shared/password-rules";
import { SwapIllustration } from "@/components/shared/swap-illustration";
import { cn } from "@/lib/utils";
import { useAuthFlow } from "./auth-flow-context";

const EASE = [0.22, 1, 0.36, 1] as const;

function PanelHeading({ title, text }: { title: ReactNode; text: string }) {
  return (
    <div>
      <h2 className="font-heading text-[clamp(1.8rem,3vw,2.6rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">
        {title}
      </h2>
      <p className="mt-3 max-w-md leading-relaxed text-(--text-muted)">{text}</p>
    </div>
  );
}

const Accent = ({ children }: { children: ReactNode }) => <span className="text-(--primary-text)">{children}</span>;

/** Login: a short welcome and the picture of a swap. Little to read, so the form gets the attention. */
export function ModuleExplorer() {
  return (
    <>
      <PanelHeading
        text="Your swaps, chats and sessions are where you left them."
        title={
          <>
            Good to see you <span className="font-serif font-normal italic">again</span>.
          </>
        }
      />
      <SwapIllustration className="mt-8 h-80 scale-90" />
    </>
  );
}

/** Signup: what it costs and what happens next, in three short lines. */
export function GoalPicker() {
  const steps = ["List a skill you can teach", "Say what you want to learn", "Get matched and book a session"];
  return (
    <>
      <PanelHeading
        text="Free, and it takes about a minute."
        title={
          <>
            Teach one thing, <span className="font-serif font-normal italic">learn</span> another.
          </>
        }
      />
      <ol className="mt-7 grid gap-3">
        {steps.map((step, index) => (
          <li className="flex items-center gap-3 text-base" key={step}>
            <span className="font-hand text-2xl leading-none text-(--primary-text)">{index + 1}.</span>
            {step}
          </li>
        ))}
      </ol>
      <SwapIllustration className="mt-6 h-80 scale-90" />
    </>
  );
}

type StepState = "done" | "active" | "next";

function ProgressSteps({ steps }: { steps: { title: string; text: string; state: StepState }[] }) {
  return (
    <ol className="mt-7 grid rounded-lg border border-(--line) bg-(--surface) p-2">
      {steps.map(({ title, text, state }, index) => (
        <li className="relative flex gap-3.5 rounded-md p-3 transition-colors duration-200 hover:bg-(--surface-2)" key={title}>
          {index < steps.length - 1 && (
            <i
              aria-hidden="true"
              className={cn(
                "absolute top-11 bottom-[-0.75rem] left-[1.56rem] w-px transition-colors duration-300",
                state === "done" ? "bg-(--primary-solid)" : "bg-(--line-strong)",
              )}
            />
          )}
          <b
            className={cn(
              "relative z-10 grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold transition-colors duration-300",
              state === "done" && "border-(--primary-solid) bg-(--primary-solid) text-(--on-primary)",
              state === "active" && "border-(--primary-solid) bg-(--primary-soft) text-(--on-primary-soft)",
              state === "next" && "border-(--line-strong) bg-(--surface) text-(--text-muted)",
            )}
          >
            {state === "done" ? <Check size={14} strokeWidth={3} /> : index + 1}
          </b>
          <p className="grid gap-0.5 pt-0.5">
            <strong className={cn("text-sm font-semibold", state === "next" && "text-(--text-muted)")}>{title}</strong>
            <small className="text-[13px] leading-snug text-(--text-muted)">{text}</small>
          </p>
        </li>
      ))}
    </ol>
  );
}

/** Forgot password: moves on to the next step as soon as the link is sent. */
export function RecoveryTracker() {
  const { resetEmail } = useAuthFlow();

  return (
    <>
      <PanelHeading
        text="Three short steps, and your progress stays safe the whole way through."
        title={
          <>
            A safe way <Accent>back in.</Accent>
          </>
        }
      />
      <ProgressSteps
        steps={[
          {
            title: "Enter your email",
            text: resetEmail ? `Link sent to ${resetEmail}` : "The address on your account",
            state: resetEmail ? "done" : "active",
          },
          {
            title: "Open the link in your inbox",
            text: "Use this browser. The link works once and expires automatically.",
            state: resetEmail ? "active" : "next",
          },
          { title: "Choose a new password", text: "Then sign in with it.", state: "next" },
        ]}
      />
    </>
  );
}

/** Reset password: the checks tick off and the lock opens as the user types. */
export function PasswordCheck() {
  const { password } = useAuthFlow();
  const rules = getPasswordRules(password);
  const score = rules.filter((rule) => rule.valid).length;
  const complete = score === rules.length;
  const Icon = complete ? LockKeyholeOpen : LockKeyhole;

  return (
    <>
      <PanelHeading
        text="Choose something only you would know. The checks below update as you type."
        title={
          <>
            A password built to <Accent>protect you.</Accent>
          </>
        }
      />
      <div className="mt-7 rounded-lg border border-(--line) bg-(--surface) p-5">
        <div className="flex items-center gap-3.5">
          <span
            className={cn(
              "grid size-11 shrink-0 place-items-center rounded-lg transition-colors duration-300",
              complete ? "bg-(--primary-solid) text-(--on-primary)" : "bg-(--surface-3) text-(--text-muted)",
            )}
          >
            <Icon size={20} />
          </span>
          <p className="grid min-w-0 flex-1 gap-1.5">
            <strong aria-live="polite" className="text-sm font-semibold">
              {complete ? "Looks strong" : `${score} of ${rules.length} checks passed`}
            </strong>
            <span className="block h-1 overflow-hidden rounded-full bg-(--surface-3)">
              <motion.span
                animate={{ width: `${(score / rules.length) * 100}%` }}
                className="block h-full rounded-full bg-(--primary-solid)"
                initial={false}
                transition={{ duration: 0.3, ease: EASE }}
              />
            </span>
          </p>
        </div>
        <ul className="mt-4 grid gap-2.5 border-t border-(--line) pt-4">
          {rules.map((rule) => (
            <li
              className={cn(
                "flex items-center gap-2.5 text-sm transition-colors duration-200",
                rule.valid ? "font-semibold text-(--text)" : "text-(--text-muted)",
              )}
              key={rule.text}
            >
              <i
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-full border transition-colors duration-200",
                  rule.valid ? "border-(--primary-solid) bg-(--primary-solid) text-(--on-primary)" : "border-(--line-strong) text-transparent",
                )}
              >
                <Check size={12} strokeWidth={3} />
              </i>
              {rule.text}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export function VerifyJourney() {
  return (
    <>
      <PanelHeading
        text="You're one click from your profile. It only takes a minute to set up after this."
        title={
          <>
            Your link is <Accent>on its way.</Accent>
          </>
        }
      />
      <ProgressSteps
        steps={[
          { title: "Account created", text: "Your details are saved.", state: "done" },
          { title: "Verify your email", text: "Open the link we sent you.", state: "active" },
          { title: "Complete your profile", text: "Add the skills you have and want.", state: "next" },
        ]}
      />
    </>
  );
}

export function RetryJourney() {
  return (
    <>
      <PanelHeading
        text="Links expire to keep your account safe. Nothing on your account has changed."
        title={
          <>
            Let&apos;s get you <Accent>back on track.</Accent>
          </>
        }
      />
      <ProgressSteps
        steps={[
          { title: "This link didn't work", text: "It may have expired or already been used.", state: "done" },
          { title: "Request a new one", text: "It only takes a moment.", state: "active" },
          { title: "Sign in as usual", text: "Everything will be where you left it.", state: "next" },
        ]}
      />
    </>
  );
}
