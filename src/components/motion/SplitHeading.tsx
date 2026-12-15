"use client";

import { SplitText } from "gsap/SplitText";
import { useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { ease, dur, REVEAL_AT } from "@/lib/motion/tokens";
import { openingTop, useMotion } from "@/lib/motion/useMotion";
import { transition } from "@/lib/transition/engine";

gsap.registerPlugin(SplitText);

type Props = { as?: "h1" | "h2" | "h3" | "p"; className?: string; children: ReactNode };

/** Letters roll up from behind a mask. Screen readers get one intact label. */
export function SplitHeading({ as: Tag = "h2", className, children }: Props) {
  const ref = useRef<HTMLHeadingElement>(null);

  useMotion((el, { entered, landed }) => {
    const top = openingTop(el);
    const visible = top < window.innerHeight;
    // On a first load, text already on screen is left alone: hiding painted text
    // to animate it back in is a flash, and it delays LCP.
    if (visible && (!transition.busy || top + el.offsetHeight < 0)) return;

    const split = SplitText.create(el, { type: "words,chars", mask: "chars", charsClass: "zx-ch" });
    const roll = gsap.from(split.chars, {
      yPercent: 140,
      duration: dur.slow,
      ease: ease.out,
      stagger: { amount: Math.min(0.03 * split.chars.length, 0.8) },
      paused: true,
      onComplete: () => split.revert(),
    });
    if (visible) entered(() => roll.play());
    else landed(() => ScrollTrigger.create({ trigger: el, start: `clamp(top ${REVEAL_AT * 100}%)`, onEnter: (self) => { self.kill(); roll.play(); } }));
  }, ref);

  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
