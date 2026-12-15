"use client";

import Image from "next/image";
import { useRef } from "react";
import { Media } from "@/components/media/Media";
import { gsap } from "@/lib/motion/gsap";
import { GlyphRow, useRow, type RowProps } from "./GlyphRow";

/** One value drives the drone, its scan line and how much of the word is mapped. */
export function DroneRow({ service, active }: RowProps) {
  const root = useRef<HTMLAnchorElement>(null);
  const state = useRef({ t: 0, v: 0 });
  useRow(
    active,
    root,
    ({ $, onStop }) => {
      const s = state.current;
      const draw = painter($, s);
      gsap.set($(".zx-svc__media"), { "--open": 1 });
      gsap.to(s, { t: 1, duration: 2.3 * (1 - s.t) + 0.15, ease: "sine.inOut", overwrite: true, onUpdate: draw, onComplete: () => void gsap.to($(".zx-scan"), { opacity: 0, duration: 0.4 }) });
      gsap.to($(".zx-craft"), { autoAlpha: 1, scale: 1, duration: 0.4, ease: "power2.out", overwrite: "auto" });
      gsap.to($(".zx-scan"), { opacity: 1, duration: 0.3, overwrite: true });
      const float = gsap.to($(".zx-craft img"), { y: -7, rotate: 1.4, duration: 1.15, ease: "sine.inOut", repeat: -1, yoyo: true });
      onStop(() => float.kill());
    },
    ({ $ }) => {
      const s = state.current;
      const draw = painter($, s);
      gsap.to(s, { t: 0, duration: 0.35 + 0.35 * s.t, ease: "power2.inOut", overwrite: true, onUpdate: draw });
      gsap.to($(".zx-craft"), { autoAlpha: 0, scale: 0.8, duration: 0.3, delay: 0.2, ease: "power2.in", overwrite: "auto" });
      gsap.to($(".zx-craft img"), { y: 0, rotate: 0, duration: 0.4, overwrite: true });
      gsap.to($(".zx-scan"), { opacity: 0, duration: 0.3, delay: 0.15, overwrite: true });
    },
  );
  return (
    <GlyphRow
      root={root}
      service={service}
      extras={
        <span className="zx-flightpath">
          <span className="zx-scan" />
          <span className="zx-craft">
            <span>
              <Image src="/media/services/aerial/craft.webp" alt="" width={520} height={350} sizes="140px" />
            </span>
          </span>
        </span>
      }
    >
      <Media folder="projects/open-water" sizes="60vw" className="zx-mapped" />
    </GlyphRow>
  );
}

function painter($: (s: string) => HTMLElement, s: { t: number; v: number }) {
  const path = $(".zx-flightpath");
  const craft = $(".zx-craft");
  const mapped = $(".zx-mapped");
  const tilt = $(".zx-craft > span");
  const width = path.offsetWidth;
  let last = s.t;
  return () => {
    const speed = s.t - last;
    last = s.t;
    s.v += (speed - s.v) * 0.2;
    path.style.setProperty("--x", `${s.t * width}px`);
    craft.style.left = `${s.t * 100}%`;
    mapped.style.clipPath = `inset(0 ${(1 - s.t) * 100}% 0 0)`;
    // Leans into its direction of travel, like the real thing.
    tilt.style.transform = `rotate(${Math.max(-12, Math.min(12, s.v * 620))}deg)`;
  };
}
