"use client";

import { useRef } from "react";
import { Media } from "@/components/media/Media";
import { gsap } from "@/lib/motion/gsap";
import { GlyphRow, useRow, type RowProps } from "./GlyphRow";

/** Focus, shutter, flash: the brackets settle, then one exposure is taken. */
export function PhotoRow({ service, active }: RowProps) {
  const root = useRef<HTMLAnchorElement>(null);
  const shot = useRef<gsap.core.Timeline>(undefined);
  useRow(
    active,
    root,
    ({ $, $$, onStop }) => {
      const [first, second] = $$(".zx-media") as [HTMLElement, HTMLElement];
      const blades = $$(".zx-blade");
      gsap.set($(".zx-svc__media"), { "--open": 1 });
      gsap.set(second, { autoAlpha: 0 });
      gsap.set(first, { autoAlpha: 1 });
      $$(".zx-focus > i").forEach((b, i) =>
        gsap.to(b, { x: 0, y: 0, autoAlpha: 1, duration: 0.6, delay: i * 0.03, ease: "back.out(1.7)", overwrite: true, startAt: { x: i % 2 ? 46 : -46, y: i < 2 ? -26 : 26 } }),
      );
      const tl = gsap.timeline();
      tl.to(blades, { scaleY: 0, duration: 0.42, ease: "power3.inOut" }, 0.12)
        .to($$(".zx-focus > i"), { borderColor: "#0047ff", duration: 0.12 }, 0.66)
        // The exposure: close, change picture, open into one soft flash.
        .to(blades, { scaleY: 1, duration: 0.11, ease: "power2.in" }, 0.86)
        .set(first, { autoAlpha: 0 }, 0.98)
        .set(second, { autoAlpha: 1 }, 0.98)
        .set($(".zx-flash"), { opacity: 0.8 }, 0.98)
        .to(blades, { scaleY: 0, duration: 0.2, ease: "power2.out" }, 1)
        .to($(".zx-flash"), { opacity: 0, duration: 0.5, ease: "power2.out" }, 1.02)
        .fromTo(second, { scale: 1.12 }, { scale: 1, duration: 1.6, ease: "power3.out" }, 1);
      shot.current = tl;
      onStop(() => tl.kill());
    },
    ({ $, $$ }) => {
      gsap.to($$(".zx-blade"), { scaleY: 1, duration: 0.38, ease: "power3.inOut", overwrite: true });
      gsap.to($(".zx-flash"), { opacity: 0, duration: 0.2, overwrite: true });
      $$(".zx-focus > i").forEach((b, i) => gsap.to(b, { x: i % 2 ? 30 : -30, y: i < 2 ? -18 : 18, autoAlpha: 0, borderColor: "#0a0a0b", duration: 0.36, ease: "power2.in", overwrite: true }));
    },
  );
  return (
    <GlyphRow
      root={root}
      service={service}
      extras={
        <span className="zx-focus">
          <i />
          <i />
          <i />
          <i />
        </span>
      }
    >
      <Media folder="projects/last-light" sizes="70vw" />
      <Media folder="services/photography" n={2} sizes="70vw" />
      <span className="zx-blade is-top" />
      <span className="zx-blade is-bottom" />
      <span className="zx-flash" />
    </GlyphRow>
  );
}
