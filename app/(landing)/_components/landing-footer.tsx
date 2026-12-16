"use client";

import { Mail, MapPin } from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import Link from "next/link";
import { useRef, type ReactNode } from "react";

import { Brand } from "@/components/shared/brand";
import { contact, modules } from "../landing-data";
import { useLanding } from "./landing-provider";
import { ThemeSwitch } from "./theme-switch";

const SOCIAL_ICONS: Record<(typeof contact.socials)[number]["id"], string> = {
  github:
    "M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.7 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.1 0 4.7-2.8 5.7-5.5 6 .4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3Z",
  linkedin:
    "M20.4 20.4h-3.5v-5.6c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9v5.7H9.3V9h3.4v1.6c.5-.9 1.6-1.9 3.4-1.9 3.6 0 4.3 2.4 4.3 5.5v6.2ZM5.3 7.4a2 2 0 1 1 0-4.1 2 2 0 0 1 0 4.1Zm1.8 13H3.6V9h3.5v11.4Z",
  youtube:
    "M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8ZM9.6 15.6V8.4l6.2 3.6-6.2 3.6Z",
  x: "M18.2 2.3h3.3l-7.2 8.2 8.5 11.2h-6.7l-5.2-6.8-6 6.8H1.6l7.7-8.8L1.2 2.3H8l4.7 6.2 5.5-6.2Zm-1.2 17.4h1.8L7 4.2H5l12 15.5Z",
};

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="font-heading text-sm font-extrabold">{title}</h3>
      <ul className="mt-4 grid gap-2.5">{children}</ul>
    </div>
  );
}

const LINK = "inline-block text-[15px] text-(--text-muted) transition duration-200 hover:translate-x-1 hover:text-(--text)";

export function LandingFooter() {
  const { scrollToSection } = useLanding();
  const footerRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: footerRef, offset: ["start end", "end end"] });
  const wordmarkY = useTransform(scrollYProgress, [0, 1], ["42%", "0%"]);

  return (
    <footer className="relative overflow-hidden rounded-t-xl border-t border-(--line) bg-(--surface)" ref={footerRef}>
      <div className="mx-auto max-w-7xl px-5 pt-16 sm:px-8 sm:pt-20">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr] lg:gap-12">
          <div>
            <h3 className="font-heading text-2xl leading-tight font-extrabold tracking-tight text-balance">
              One profile for everything you learn.
            </h3>
            <div className="mt-6 flex gap-2">
              {contact.socials.map(({ id, label, href }) => (
                <a
                  aria-label={label}
                  className="grid size-10 place-items-center rounded-lg border border-(--line) text-(--text-muted) transition duration-200 hover:-translate-y-1 hover:border-(--primary-solid) hover:text-(--primary-text)"
                  href={href}
                  key={id}
                  rel="noreferrer"
                  target="_blank"
                  title={label}
                >
                  <svg aria-hidden="true" className="size-4 fill-current" viewBox="0 0 24 24">
                    <path d={SOCIAL_ICONS[id]} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          <FooterColumn title="Modules">
            {modules.map(({ id, label }) => (
              <li key={id}>
                <Link className={LINK} href={`/features/${id}`}>
                  {label}
                </Link>
              </li>
            ))}
          </FooterColumn>

          <FooterColumn title="Navigate">
            {[
              { label: "Home", target: "#top" },
              { label: "Case study", target: "#case-study" },
              { label: "FAQs", target: "#faq" },
            ].map(({ label, target }) => (
              <li key={target}>
                <button className={LINK} onClick={() => scrollToSection(target)} type="button">
                  {label}
                </button>
              </li>
            ))}
            <li>
              <Link className={LINK} href="/login">
                Login
              </Link>
            </li>
            <li>
              <Link className={LINK} href="/signup">
                Sign up
              </Link>
            </li>
          </FooterColumn>

          <FooterColumn title="Contact">
            <li>
              <a className="flex items-center gap-2.5 text-[15px] break-all text-(--text-muted) transition-colors hover:text-(--text)" href={`mailto:${contact.email}`}>
                <Mail className="shrink-0" size={16} />
                {contact.email}
              </a>
            </li>
            <li className="flex items-start gap-2.5 text-[15px] text-(--text-muted)">
              <MapPin className="mt-0.5 shrink-0" size={16} />
              {contact.location}
            </li>
            <li className="mt-2 flex items-center gap-3">
              <ThemeSwitch />
              <span className="text-[13px] font-semibold text-(--text-subtle)">Light or dark</span>
            </li>
          </FooterColumn>
        </div>
      </div>

      <div aria-hidden="true" className="mt-12 overflow-hidden select-none">
        <motion.p
          className="text-center font-heading text-[clamp(3.5rem,17.5vw,17rem)] leading-[0.82] font-extrabold tracking-[-0.05em] whitespace-nowrap bg-linear-to-b from-(--line-strong) to-(--surface) bg-clip-text pb-[0.1em] text-transparent"
          style={{ y: wordmarkY }}
        >
          SkillVerse
        </motion.p>
      </div>

      <div className="relative border-t border-(--line) bg-(--surface)">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-6 sm:flex-row sm:px-8">
          <Link aria-label="Skill-Verse home" href="/">
            <Brand />
          </Link>
          <p className="text-center text-sm text-(--text-subtle)">
            © {new Date().getFullYear()} Skill-Verse. All rights reserved.
            <span className="block">App Version: {process.env.NEXT_PUBLIC_APP_VERSION}</span>
          </p>
          <nav aria-label="Legal" className="flex gap-5 text-sm font-semibold text-(--text-muted)">
            <Link className="transition-colors hover:text-(--text)" href="/privacy">
              Privacy
            </Link>
            <Link className="transition-colors hover:text-(--text)" href="/terms">
              Terms
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
