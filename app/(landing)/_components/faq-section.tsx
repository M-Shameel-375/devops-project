"use client";

import { Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";

import { cn } from "@/lib/utils";
import { contact, faqs } from "../landing-data";
import { Reveal, SectionHeading } from "./section-heading";

export function FaqSection() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section aria-labelledby="faq-title" className="relative py-24 sm:py-32 lg:py-40" id="faq">
      <div className="mx-auto grid max-w-7xl items-start gap-12 px-5 sm:px-8 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1fr)] lg:gap-20">
        <div className="lg:sticky lg:top-28">
          <SectionHeading
            align="left"
            description="The things people ask most before they join. Still unsure about something? Write to us."
            eyebrow="FAQs"
            id="faq-title"
            title="Questions, answered."
          />
          <Reveal className="mt-6 flex flex-wrap items-center gap-4" delay={0.1}>
            <a
              className="font-bold text-(--primary-text) underline-offset-4 hover:underline"
              href={`mailto:${contact.email}`}
            >
              Contact the team
            </a>
            <Link className="font-bold text-(--text-muted) underline-offset-4 hover:underline" href="/terms">
              Read the terms
            </Link>
          </Reveal>
        </div>

        <div className="grid gap-3">
          {faqs.map(({ question, answer }, index) => {
            const expanded = open === index;

            return (
              <Reveal delay={Math.min(index * 0.04, 0.2)} key={question}>
                <div
                  className={cn(
                    "rounded-lg border bg-(--surface) transition-[border-color,box-shadow] duration-300",
                    expanded ? "border-(--primary-soft-line) shadow-(--shadow-md)" : "border-(--line) hover:border-(--line-strong)",
                  )}
                >
                  <h3>
                    <button
                      aria-controls={`faq-answer-${index}`}
                      aria-expanded={expanded}
                      className="flex w-full items-center justify-between gap-4 rounded-lg p-5 text-left font-heading text-[17px] font-bold focus-visible:outline-2 focus-visible:outline-(--primary-solid) sm:px-6"
                      id={`faq-question-${index}`}
                      onClick={() => setOpen(expanded ? null : index)}
                      type="button"
                    >
                      {question}
                      <motion.span
                        animate={{ rotate: expanded ? 45 : 0 }}
                        className={cn(
                          "grid size-8 shrink-0 place-items-center rounded-md transition-colors duration-200",
                          expanded ? "bg-(--primary-solid) text-(--on-primary)" : "bg-(--surface-3) text-(--text)",
                        )}
                        transition={{ type: "spring", stiffness: 300, damping: 22 }}
                      >
                        <Plus size={16} />
                      </motion.span>
                    </button>
                  </h3>
                  <AnimatePresence initial={false}>
                    {expanded && (
                      <motion.div
                        animate={{ height: "auto", opacity: 1 }}
                        aria-labelledby={`faq-question-${index}`}
                        className="overflow-hidden"
                        exit={{ height: 0, opacity: 0 }}
                        id={`faq-answer-${index}`}
                        initial={{ height: 0, opacity: 0 }}
                        role="region"
                        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <p className="px-5 pb-6 leading-relaxed text-(--text-muted) sm:px-6">{answer}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
