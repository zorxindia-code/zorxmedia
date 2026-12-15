"use client";

import { useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { dur, ease, REVEAL_AT } from "@/lib/motion/tokens";
import { openingTop, useMotion } from "@/lib/motion/useMotion";
import { transition } from "@/lib/transition/engine";

const kinds = {
  rise: { from: { autoAlpha: 0, y: 32 }, to: { autoAlpha: 1, y: 0 } },
  stagger: { from: { autoAlpha: 0, y: 32 }, to: { autoAlpha: 1, y: 0 } },
  mask: { from: { clipPath: "inset(0% 0% 100% 0%)", y: "0.3em" }, to: { clipPath: "inset(0% 0% 0% 0%)", y: 0 } },
  frame: { from: { clipPath: "inset(18% 12% 18% 12% round 40px)" }, to: { clipPath: "inset(0% 0% 0% 0% round 0px)" } },
} as const;

type Props = { kind?: keyof typeof kinds; className?: string; children: ReactNode };

/** Plays once when scrolled to. "stagger" animates the direct children. */
export function Reveal({ kind = "rise", className, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useMotion(
    (el, { entered, landed }) => {
      const top = openingTop(el);
      const visible = top < window.innerHeight;
      if (visible && (!transition.busy || top + el.offsetHeight < 0)) return;

      const targets = kind === "stagger" ? [...el.children] : el;
      const { from, to } = kinds[kind];
      const tl = gsap.timeline({ paused: true });
      tl.fromTo(targets, from, { ...to, duration: dur.slow, ease: ease.block, stagger: kind === "stagger" ? 0.07 : 0, clearProps: "all" });
      if (kind === "frame") tl.from(el.firstElementChild, { scale: 1.18, duration: dur.slow * 1.25, ease: ease.block, clearProps: "transform" }, 0);
      if (visible) entered(() => tl.play());
      else landed(() => ScrollTrigger.create({ trigger: el, start: `clamp(top ${REVEAL_AT * 100}%)`, onEnter: (self) => { self.kill(); tl.play(); } }));
    },
    ref,
    [kind],
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
