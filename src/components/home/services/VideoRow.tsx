"use client";

import { useRef } from "react";
import { Media } from "@/components/media/Media";
import { gsap } from "@/lib/motion/gsap";
import { GlyphRow, useRow, type RowProps } from "./GlyphRow";

const two = (n: number) => String(Math.floor(n)).padStart(2, "0");
const ZERO = "00:00:00:00";

/** Rolling: footage in the letters and a running 24 fps timecode. */
export function VideoRow({ service, active }: RowProps) {
  const root = useRef<HTMLAnchorElement>(null);
  useRow(
    active,
    root,
    ({ $, onStop }) => {
      const code = $(".zx-rec__code");
      const began = gsap.ticker.time;
      const run = () => {
        const s = gsap.ticker.time - began;
        code.textContent = `${two(s / 3600)}:${two((s / 60) % 60)}:${two(s % 60)}:${two((s % 1) * 24)}`;
      };
      gsap.ticker.add(run);
      onStop(() => gsap.ticker.remove(run));
      gsap.to($(".zx-svc__media"), { "--open": 1, duration: 0.6, ease: "power3.inOut", overwrite: true });
      gsap.fromTo($(".zx-media"), { scale: 1.25, xPercent: -4 }, { scale: 1.08, xPercent: 4, duration: 9, ease: "sine.inOut", repeat: -1, yoyo: true, overwrite: true });
      gsap.to($(".zx-rec"), { autoAlpha: 1, y: 0, duration: 0.45, delay: 0.1, ease: "power3.out", overwrite: true });
    },
    ({ $ }) => {
      gsap.to($(".zx-svc__media"), { "--open": 0, duration: 0.45, ease: "power3.inOut", overwrite: true, onComplete: () => void gsap.killTweensOf($(".zx-media")) });
      gsap.to($(".zx-rec"), { autoAlpha: 0, y: 8, duration: 0.3, ease: "power2.in", overwrite: true, onComplete: () => void ($(".zx-rec__code").textContent = ZERO) });
    },
  );
  return (
    <GlyphRow
      root={root}
      service={service}
      extras={
        <span className="zx-rec">
          <i /> REC <span className="zx-rec__code">{ZERO}</span>
        </span>
      }
    >
      {/* Swap the folder for real footage: 01.webp, loop.mp4, loop-phone.mp4. */}
      <Media folder="projects/blue-hour" motion="hover" sizes="60vw" />
    </GlyphRow>
  );
}
