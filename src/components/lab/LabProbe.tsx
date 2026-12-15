"use client";

import { useEffect } from "react";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { scroll, type ScrollMode } from "@/lib/motion/scroll";
import { transition } from "@/lib/transition/engine";

/** Read-only hooks for the Playwright suite and scripts/measure.mjs. Lab only. */
export function LabProbe() {
  useEffect(() => {
    const w = window as unknown as { __zx?: object };
    w.__zx = {
      busy: () => transition.busy,
      triggers: () => ScrollTrigger.getAll().length,
      tweens: () => gsap.globalTimeline.getChildren(true, true, true).length,
      mode: () => scroll.mode,
      use: (mode: ScrollMode) => scroll.use(mode),
      refresh: () => ScrollTrigger.refresh(),
    };
    return () => void delete w.__zx;
  }, []);
  return null;
}
