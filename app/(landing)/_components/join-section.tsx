"use client";

import { ArrowRight, Compass, Rocket, UserRoundPlus, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Reveal } from "./section-heading";

const STEPS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: UserRoundPlus, title: "Create your free account", text: "Sign up with your email or Google in under a minute." },
  { icon: Compass, title: "Tell us your skills and goals", text: "Add what you can teach and what you want to learn next." },
  { icon: Rocket, title: "Start where it fits you", text: "Swap with a peer, join a course or project, or ask the AI tutor." },
];

export function JoinSection() {
  return (
    <section aria-labelledby="join-title" className="relative px-3 pb-24 sm:px-5 sm:pb-32" id="join">
      <Reveal className="mx-auto max-w-7xl">
        <div className="grid items-center gap-10 overflow-hidden rounded-xl bg-linear-to-br from-(--deep) to-(--deep-2) p-7 text-(--on-deep) sm:p-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:p-16">
          <div>
            <h2
              className="font-heading text-[clamp(2.1rem,4.4vw,3.5rem)] leading-[1.06] font-extrabold tracking-[-0.03em] text-balance"
              id="join-title"
            >
              Your next skill starts with one profile.
            </h2>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-(--on-deep-muted)">
              Join free today, and start building a record of what you can actually do.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Button asChild size="lg" variant="onDeep">
                <Link href="/signup">
                  Create your free account
                  <ArrowRight className="transition-transform duration-200 group-hover/button:translate-x-1" />
                </Link>
              </Button>
              <p className="text-sm text-(--on-deep-muted)">
                Already a member?{" "}
                <Link className="font-bold text-(--on-deep) underline underline-offset-4" href="/login">
                  Login
                </Link>
              </p>
            </div>
          </div>

          <ol className="grid gap-2">
            {STEPS.map(({ icon: Icon, title, text }, index) => (
              <li
                className="group flex items-start gap-4 rounded-lg border border-(--deep-line) bg-(--deep-glass) p-4 transition-colors duration-200 hover:border-(--deep-accent) sm:p-5"
                key={title}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-(--deep-surface) text-(--deep-accent)">
                  <Icon size={19} />
                </span>
                <p className="grid min-w-0 gap-0.5">
                  <strong className="font-heading font-extrabold">
                    {index + 1}. {title}
                  </strong>
                  <span className="text-sm leading-snug text-(--on-deep-muted)">{text}</span>
                </p>
              </li>
            ))}
          </ol>
        </div>
      </Reveal>
    </section>
  );
}
