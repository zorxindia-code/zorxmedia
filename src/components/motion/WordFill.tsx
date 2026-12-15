"use client";

import { SplitText } from "gsap/SplitText";
import { useRef, type ReactNode } from "react";
import { gsap } from "@/lib/motion/gsap";
import { scroll } from "@/lib/motion/scroll";
import { useMotion } from "@/lib/motion/useMotion";

gsap.registerPlugin(SplitText);

/** Words darken one by one as the paragraph is read past. */
export function WordFill({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useMotion((el, { onCleanup }) => {
    const split = SplitText.create(el, { type: "words" });
    gsap.fromTo(split.words, { opacity: 0.22 }, { opacity: 1, ease: "none", stagger: 0.1, scrollTrigger: { trigger: el, start: "clamp(top 82%)", end: "clamp(bottom 48%)", scrub: scroll.scrub } });
    onCleanup(() => split.revert());
  }, ref);
  return (
    <p ref={ref} className={className}>
      {children}
    </p>
  );
}
