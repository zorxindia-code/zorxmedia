"use client";

import { useRef, type ReactNode } from "react";
import { Media } from "@/components/media/Media";
import { gsap } from "@/lib/motion/gsap";
import { GlyphRow, useRow, type RowProps } from "./GlyphRow";

const line = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const icons: { id: string; art: ReactNode }[] = [
  { id: "heart", art: <path fill="currentColor" d="M12 20.3C5.6 15.6 3 12.4 3 8.9 3 6.2 5.1 4.2 7.6 4.2c1.800 0 3.400 1 4.400 2.600 1-1.600 2.600-2.600 4.400-2.600C18.900 4.200 21 6.200 21 8.900c0 3.500-2.600 6.700-9 11.400Z" /> },
  { id: "like", art: <path fill="currentColor" d="M3.500 10.500h3.200v9.200H3.500zM8.300 19V10.600l3.900-6.900c1.500 0 2.500 1.100 2.500 2.500 0 .9-.3 2-.7 3.100h4.700c1.300 0 2.200 1.200 1.900 2.400l-1.500 6.300c-.2 1-1.100 1.700-2.100 1.700h-6.100c-1 0-1.900-.2-2.600-.7Z" /> },
  { id: "comment", art: <path fill="currentColor" d="M12 4.200c5 0 9 3.200 9 7.300s-4 7.300-9 7.300c-.9 0-1.800-.1-2.600-.3L4.800 20.700l1-3.900C4.100 15.500 3 13.600 3 11.500c0-4.100 4-7.300 9-7.300Z" /> },
  { id: "instagram", art: <g {...line}><rect x="4" y="4" width="16" height="16" rx="4.800" /><circle cx="12" cy="12" r="3.700" /><circle cx="16.600" cy="7.400" r=".6" fill="currentColor" /></g> },
  { id: "share", art: <path {...line} d="M20.500 3.500 3.800 9.700l6.900 3.600 3.600 6.900ZM10.700 13.300l4.200-4.200" /> },
];

/** Five reactions spring out around the words, then drift. */
export function SocialRow({ service, active }: RowProps) {
  const root = useRef<HTMLAnchorElement>(null);
  useRow(
    active,
    root,
    ({ $, $$, onStop }) => {
      gsap.to($(".zx-svc__media"), { "--open": 1, duration: 0.6, ease: "power3.inOut", overwrite: true });
      $$(".zx-react").forEach((el, i) => gsap.to(el, { autoAlpha: 1, scale: 1, y: 0, rotate: 0, duration: 0.7, delay: 0.08 + i * 0.07, ease: "back.out(2.1)", overwrite: true, startAt: { y: 26, rotate: i % 2 ? 18 : -18 } }));
      const drift = $$(".zx-react > span").map((el, i) => gsap.to(el, { y: i % 2 ? 7 : -8, rotate: i % 2 ? -4 : 5, duration: 1.5 + i * 0.16, delay: 0.5, ease: "sine.inOut", repeat: -1, yoyo: true }));
      onStop(() => drift.forEach((d) => d.kill()));
    },
    ({ $, $$ }) => {
      gsap.to($(".zx-svc__media"), { "--open": 0, duration: 0.45, ease: "power3.inOut", overwrite: true });
      $$(".zx-react").forEach((el, i) => gsap.to(el, { autoAlpha: 0, scale: 0.3, duration: 0.3, delay: i * 0.025, ease: "power2.in", overwrite: true }));
      gsap.to($$(".zx-react > span"), { y: 0, rotate: 0, duration: 0.3, overwrite: true });
    },
  );
  return (
    <GlyphRow
      root={root}
      service={service}
      extras={icons.map((icon) => (
        <span key={icon.id} className="zx-react" data-icon={icon.id}>
          <span>
            <svg viewBox="0 0 24 24">{icon.art}</svg>
          </span>
        </span>
      ))}
    >
      <Media folder="projects/neon-night" motion="hover" sizes="75vw" />
    </GlyphRow>
  );
}
