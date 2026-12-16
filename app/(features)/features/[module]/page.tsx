import { ArrowRight, Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { modules, type ModuleId } from "@/shared/platform/modules";
import { FeaturePreview } from "../../feature-preview";
import { FEATURES, STATUS_TEXT } from "../feature-content";

type Props = { params: Promise<{ module: string }> };

const find = (id: string) => modules.find((item) => item.id === id);

export function generateStaticParams() {
  return modules.map((item) => ({ module: item.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = find((await params).module);
  if (!item) return { title: "Not found | Skill-Verse" };
  return { title: `${item.label} | Skill-Verse`, description: FEATURES[item.id].intro };
}

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-8">
      <p className="text-[13px] font-semibold tracking-wide text-(--primary-text) uppercase">{eyebrow}</p>
      <h2 className="mt-1 font-heading text-[clamp(1.6rem,3vw,2.2rem)] leading-tight font-semibold tracking-[-0.02em]">{title}</h2>
    </div>
  );
}

/** One page per module: what it is, how it works, what you get and the common questions. */
export default async function Page({ params }: Props) {
  const item = find((await params).module);
  if (!item) notFound();

  const content = FEATURES[item.id as ModuleId];
  const Icon = item.icon;
  const live = content.status === "live";
  const others = modules.filter((other) => other.id !== item.id);

  return (
    <>
      <section className="border-b border-(--line) bg-(--surface)">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:py-20">
          <div className="animate-in duration-500 fade-in slide-in-from-bottom-2">
            <p className="flex flex-wrap items-center gap-2.5 text-sm font-semibold text-(--primary-text)">
              <span className="grid size-9 place-items-center rounded-xl bg-(--primary-soft) text-(--on-primary-soft)"><Icon size={18} /></span>
              {content.eyebrow}
              <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", live ? "bg-(--success-soft) text-(--success)" : "bg-(--warning-soft) text-(--warning)")}>{STATUS_TEXT[content.status]}</span>
            </p>
            <h1 className="mt-5 font-heading text-[clamp(2.1rem,5vw,3.4rem)] leading-[1.05] font-semibold tracking-[-0.03em] text-balance">{content.title}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-(--text-muted)">{content.intro}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link href="/signup">{live ? item.action : "Join free today"} <ArrowRight size={17} /></Link></Button>
              {!live && <Button asChild size="lg" variant="outline"><Link href="/features/swap">Start with Skill Swap</Link></Button>}
            </div>
          </div>
          <div className="animate-in delay-150 duration-500 fade-in slide-in-from-bottom-3 fill-mode-both">
            <FeaturePreview id={item.id} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <SectionTitle eyebrow="How it works" title="Four steps, start to finish." />
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {content.steps.map((step, index) => (
            <li className="relative rounded-xl border border-(--line) bg-(--surface) p-5 shadow-(--shadow-sm)" key={step.title}>
              <span className="grid size-9 place-items-center rounded-full bg-(--primary-solid) font-heading text-sm font-semibold text-(--on-primary)">{index + 1}</span>
              <h3 className="mt-4 font-heading text-lg font-semibold">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-(--text-muted)">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-(--line) bg-(--surface)">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <SectionTitle eyebrow="What you get" title={`Everything in ${item.label}.`} />
          <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
            {content.features.map(({ icon: FeatureIcon, title, text }) => (
              <div className="flex gap-3.5" key={title}>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-(--primary-soft) text-(--on-primary-soft)"><FeatureIcon size={18} /></span>
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-(--text-muted)">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:py-20">
        <div>
          <SectionTitle eyebrow="Good for" title="Who it's made for." />
          <ul className="grid gap-3">
            {content.goodFor.map((line) => (
              <li className="flex items-start gap-2.5 text-base" key={line}><Check className="mt-0.5 shrink-0 text-(--success)" size={18} /> {line}</li>
            ))}
          </ul>
        </div>
        <div>
          <SectionTitle eyebrow="Questions" title="Good to know." />
          <div className="grid gap-3">
            {content.faqs.map((faq) => (
              <details className="group rounded-xl border border-(--line) bg-(--surface) p-5 open:shadow-(--shadow-sm)" key={faq.question}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  <ArrowRight className="shrink-0 text-(--text-subtle) transition-transform duration-200 group-open:rotate-90" size={17} />
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-(--text-muted)">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="overflow-hidden rounded-xl bg-(--sidebar-bg) p-8 text-(--sidebar-strong) sm:p-12">
          <h2 className="max-w-xl font-heading text-[clamp(1.6rem,3vw,2.3rem)] leading-tight font-semibold tracking-[-0.02em]">One free account opens all four modules.</h2>
          <p className="mt-3 max-w-xl text-(--sidebar-text)">Start with a skill swap today. Everything you do builds the same profile and Trust Score.</p>
          <Button asChild className="mt-6" size="lg" variant="secondary"><Link href="/signup">Create your account <ArrowRight size={17} /></Link></Button>
          <div className="mt-10 grid gap-3 border-t border-(--sidebar-line) pt-6 sm:grid-cols-3">
            {others.map(({ id, label, summary, icon: OtherIcon }) => (
              <Link className="group flex items-center gap-3 rounded-xl p-2 transition-colors duration-150 hover:bg-(--sidebar-hover)" href={`/features/${id}`} key={id}>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-(--sidebar-active)"><OtherIcon size={18} /></span>
                <span className="grid min-w-0">
                  <strong className="text-sm">{label}</strong>
                  <small className="truncate text-[13px] text-(--sidebar-text)">{summary}</small>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
