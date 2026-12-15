"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { gsap } from "@/lib/motion/gsap";
import { scroll } from "@/lib/motion/scroll";
import { media } from "@/lib/motion/tokens";
import { useMotion } from "@/lib/motion/useMotion";

type Props = {
  /** Scroll distance in viewport heights. Keep to 2.5 or less. */
  length: number;
  /** Build the scrubbed timeline. May return a cleanup. */
  build: (timeline: gsap.core.Timeline, stage: HTMLElement) => void | (() => void);
  className?: string;
  label?: string;
  children: ReactNode;
};

/**
 * A scroll-driven scene held in place by CSS position: sticky, not by a
 * ScrollTrigger pin. The scroll length is in the server HTML, so nothing jumps
 * at hydration, restored scroll positions are valid straight away, and the stage
 * survives being inside a transformed page during a transition.
 *
 * Below 900px, and with reduced motion, it is an ordinary block.
 */
export function Scene({ length, build, className = "", label, children }: Props) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useMotion((el, { onCleanup }) => {
    const mm = gsap.matchMedia();
    mm.add(media.scene, () => {
      const timeline = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: scroll.scrub, invalidateOnRefresh: true },
      });
      return build(timeline, stage.current!) ?? undefined;
    });
    onCleanup(() => mm.revert());
  }, root);

  return (
    <section ref={root} aria-label={label} className="zx-scene" style={{ "--scene": length } as CSSProperties}>
      <div ref={stage} className={`zx-scene__stage ${className}`}>
        {children}
      </div>
    </section>
  );
}
