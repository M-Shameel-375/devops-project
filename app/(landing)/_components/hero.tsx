"use client";

import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";

import { ScribbleUnderline } from "@/components/shared/scribble";
import { SwapIllustration } from "@/components/shared/swap-illustration";
import { Button } from "@/components/ui/button";
import { useLanding } from "./landing-provider";

const EASE = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  const { ready, scrollToSection } = useLanding();

  const entrance = (delay: number) => ({
    animate: ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 },
    initial: false as const,
    transition: { duration: 0.7, delay: ready ? delay : 0, ease: EASE },
  });

  return (
    <section aria-labelledby="hero-title" className="relative pt-32 pb-20 sm:pt-40 lg:pb-28" id="top">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-10">
        <div>
          <motion.p {...entrance(0)} className="text-sm font-semibold text-(--text-muted)">
            Peer-to-peer learning for IT and CS graduates
          </motion.p>

          <motion.h1
            {...entrance(0.06)}
            className="mt-5 font-heading text-[clamp(2.6rem,6vw,4.6rem)] leading-[1.02] font-bold tracking-[-0.035em] text-balance"
            id="hero-title"
          >
            Swap what you <span className="font-serif font-normal tracking-normal italic">know</span> for what you{" "}
            <ScribbleUnderline delay={0.9} play={ready}>don&apos;t</ScribbleUnderline>.
          </motion.h1>

          <motion.p {...entrance(0.14)} className="mt-6 max-w-xl text-lg leading-relaxed text-pretty text-(--text-muted)">
            Find someone who can teach the skill you&apos;re after and wants one you already have. Plan sessions, meet on video, and keep a record of what you learned.
          </motion.p>

          <motion.div {...entrance(0.22)} className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Button asChild className="h-12 rounded-full px-6 text-[15px]" size="lg">
              <Link href="/signup">
                Start swapping, it&apos;s free
                <ArrowRight className="transition-transform duration-200 group-hover/button:translate-x-1" />
              </Link>
            </Button>
            <button className="text-[15px] font-semibold underline decoration-(--line-strong) decoration-2 underline-offset-[6px] transition-colors duration-200 hover:decoration-(--primary-solid)" onClick={() => scrollToSection("#modules")} type="button">
              See how it works
            </button>
          </motion.div>
        </div>

        {/* Two people whose skills mirror each other: the whole idea, in one picture. */}
        <motion.div {...entrance(0.3)}>
          <SwapIllustration />
        </motion.div>
      </div>
    </section>
  );
}
