"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { MotionConfig } from "motion/react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { ModuleId } from "../landing-data";

gsap.registerPlugin(ScrollTrigger);

/** Survives client navigation. Session storage also covers a page refresh. */
let preloaderPlayed = false;
export const INTRO_STORAGE_KEY = "sv-intro-played";

interface LandingContextValue {
  /** True once the preloader has opened enough for the page to start animating. */
  ready: boolean;
  markReady: () => void;
  activeModule: ModuleId;
  setActiveModule: (id: ModuleId) => void;
  scrollToSection: (selector: string, offset?: number) => void;
  goToModule: (id: ModuleId) => void;
}

const LandingContext = createContext<LandingContextValue | null>(null);

export function useLanding() {
  const value = useContext(LandingContext);
  if (!value) throw new Error("useLanding must be used inside LandingProvider");
  return value;
}

export function LandingProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(() => preloaderPlayed);
  const [activeModule, setActiveModule] = useState<ModuleId>("swap");
  const lenisRef = useRef<Lenis | null>(null);

  // Smooth scrolling. GSAP's ticker drives Lenis, so ScrollTrigger always reads
  // the same scroll position that is on screen.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.95 });
    lenisRef.current = lenis;
    if (!preloaderPlayed) lenis.stop();
    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Holds the page at the top while the preloader is on screen.
  useEffect(() => {
    if (ready) return;

    const root = document.documentElement;
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    root.style.overflow = "hidden";

    return () => {
      root.style.overflow = "";
      window.history.scrollRestoration = previous;
    };
  }, [ready]);

  const markReady = useCallback(() => {
    preloaderPlayed = true;
    try {
      window.sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
    } catch {
      // Storage can be blocked. The intro just plays again next time.
    }
    setReady(true);
    lenisRef.current?.start();
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, []);

  const scrollToSection = useCallback((selector: string, offset = 0) => {
    const target = document.querySelector<HTMLElement>(selector);
    if (!target) return;

    if (lenisRef.current) lenisRef.current.scrollTo(target, { duration: 1.3, offset });
    else target.scrollIntoView();
  }, []);

  const goToModule = useCallback(
    (id: ModuleId) => {
      setActiveModule(id);
      scrollToSection("#module-explorer", -96); // Clears the floating nav.
    },
    [scrollToSection],
  );

  const value = useMemo(
    () => ({ ready, markReady, activeModule, setActiveModule, scrollToSection, goToModule }),
    [ready, markReady, activeModule, scrollToSection, goToModule],
  );

  return (
    <LandingContext.Provider value={value}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LandingContext.Provider>
  );
}
