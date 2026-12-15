"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { Scene } from "@/components/motion/Scene";
import { still } from "@/lib/content/placeholders";
import type { gsap } from "@/lib/motion/gsap";
import { scroll, type ScrollMode } from "@/lib/motion/scroll";

export function ScrollLab() {
  const [mode, setMode] = useState<ScrollMode>("native");
  // Restore the site default on the way out.
  useEffect(() => () => void scroll.use("native"), []);

  const pick = async (next: ScrollMode) => {
    await scroll.use(next, new URLSearchParams(location.search).has("force"));
    setMode(scroll.mode);
  };

  const build = useCallback((tl: gsap.core.Timeline, stage: HTMLElement) => {
    tl.fromTo(stage.querySelector("[data-panel]"), { scale: 0.35, rotate: -8 }, { scale: 1, rotate: 0, duration: 0.6 }, 0)
      .fromTo(stage.querySelectorAll("[data-line]"), { xPercent: (i: number) => (i % 2 ? 30 : -30) }, { xPercent: 0, duration: 0.6 }, 0)
      .to(stage.querySelector("[data-panel]"), { scale: 0.8, duration: 0.4 }, 0.6);
  }, []);

  return (
    <>
      <div className="zx-wrap zx-filters sticky top-24 z-10" role="group" aria-label="Scroll engine">
        {(["native", "lenis"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => pick(m)}>
            {m === "native" ? "Native scroll" : "Lenis"}
          </button>
        ))}
      </div>
      {/* Remount so scrub is rebuilt for the chosen engine. */}
      <Scene key={mode} length={2} build={build} label="Scroll test scene" className="grid min-h-[80svh] place-items-center overflow-clip">
        <p data-line className="zx-display absolute top-[16%] text-[length:var(--text-d1)] whitespace-nowrap">Scroll test</p>
        <div data-panel className="relative aspect-[16/10] w-[min(70vw,60rem)] overflow-clip rounded-[var(--radius-frame)]">
          <Image src={still("tide")} alt="" fill sizes="70vw" />
        </div>
        <p data-line className="zx-display absolute bottom-[10%] text-[length:var(--text-d1)] whitespace-nowrap">Scroll test</p>
      </Scene>
    </>
  );
}
