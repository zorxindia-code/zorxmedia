"use client";

import { useRef } from "react";
import { Media } from "@/components/media/Media";
import { gsap } from "@/lib/motion/gsap";
import { scroll } from "@/lib/motion/scroll";
import { useMotion } from "@/lib/motion/useMotion";

/** A wide picture that opens to full size as it arrives. */
export function GrowBand({ folder, n, motion, alt }: { folder: string; n?: number; motion?: boolean; alt?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useMotion((el) => {
    const st = { trigger: el, start: "clamp(top 95%)", end: "top 20%", scrub: scroll.scrub };
    gsap.fromTo(el.firstElementChild, { clipPath: "inset(12% 16% 12% 16% round 2rem)" }, { clipPath: "inset(0% 0% 0% 0% round 2rem)", ease: "none", scrollTrigger: st });
  }, ref);
  return (
    <div ref={ref} className="zx-wrap">
      <Media folder={folder} n={n} alt={alt} sizes="92vw" motion={motion ? "visible" : undefined} className="zx-band" />
    </div>
  );
}
