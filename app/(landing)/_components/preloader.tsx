"use client";

import { gsap } from "gsap";
import { useEffect, useRef, useState } from "react";

import { Brand } from "@/components/shared/brand";
import { useLanding } from "./landing-provider";

const HOLD_SECONDS = 0.9;
const RISE_SECONDS = 1.6;

/**
 * A solid curtain with an oval lower edge. The curtain, the oval and the logo are
 * one piece, and they all rise together to uncover the page.
 */
export function Preloader() {
  const { ready, markReady } = useLanding();
  const [finished, setFinished] = useState(ready);
  const rootRef = useRef<HTMLDivElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ready) return;

    const context = gsap.context(() => {
      const timeline = gsap.timeline({ onComplete: () => setFinished(true) });

      if (document.documentElement.dataset.introPlayed) {
        timeline.call(markReady);
        return;
      }

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        timeline.to(rootRef.current, { opacity: 0, duration: 0.25, delay: 0.3, onStart: markReady });
        return;
      }

      timeline
        .to(curtainRef.current, { yPercent: -115, duration: RISE_SECONDS, ease: "power3.inOut", delay: HOLD_SECONDS })
        // The page starts revealing as the curtain clears the middle of the screen.
        .call(markReady, undefined, HOLD_SECONDS + RISE_SECONDS * 0.45);
    });

    return () => context.revert();
    // The intro runs once, for the page load that mounted it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (finished) return null;

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed inset-0 z-100 overflow-hidden [[data-intro-played]_&]:hidden"
        data-preloader
        ref={rootRef}
      >
        <noscript>
          <style>{"[data-preloader]{display:none}"}</style>
        </noscript>

        <div className="absolute inset-0 bg-(--deep-2)" ref={curtainRef}>
          <span className="absolute -bottom-[10vh] -left-[20%] h-[22vh] w-[140%] rounded-[50%] bg-(--deep-2)" />

          <div className="absolute inset-0 grid place-items-center">
            <div className="animate-in duration-700 ease-out fade-in zoom-in-95">
              <div className="scale-[1.6] sm:scale-[2]">
                <Brand light />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
