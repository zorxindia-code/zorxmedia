"use client";

import { useRef, useState } from "react";
import { Media } from "@/components/media/Media";
import { SplitHeading } from "@/components/motion/SplitHeading";
import { gsap } from "@/lib/motion/gsap";
import { scroll } from "@/lib/motion/scroll";
import { media } from "@/lib/motion/tokens";
import { useMotion } from "@/lib/motion/useMotion";

const cards = [
  { name: "Launch film", note: "The full story, 16:9", folder: "projects/low-rider", n: 1 },
  { name: "Vertical reel", note: "Built for the feed, 9:16", folder: "projects/street-motion", n: 2 },
  { name: "Stills library", note: "Campaign and press", folder: "services/photography", n: 2 },
  { name: "Hero loop", note: "For the top of your site", folder: "projects/blue-hour", n: 1 },
  { name: "Cutdowns", note: "Short edits from one master", folder: "projects/last-light", n: 1 },
  { name: "Aerial set", note: "Place and scale", folder: "projects/open-water", n: 2 },
  { name: "Event recap", note: "The room, remembered", folder: "projects/amber-stage", n: 1 },
];

export function Fan() {
  const root = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(3);
  useMotion((el, { onCleanup }) => {
    const mm = gsap.matchMedia();
    mm.add(media.scene, () => {
      const items = [...el.children];
      gsap.fromTo(
        items,
        { x: 0, y: 60, rotate: (i: number) => (i - 3) * 2 },
        {
          x: (i: number) => (i - 3) * Math.min(window.innerWidth, 1920) * 0.118,
          y: (i: number) => (i - 3) ** 2 * 9,
          rotate: (i: number) => (i - 3) * 5,
          ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 95%", end: "top 35%", scrub: scroll.scrub, invalidateOnRefresh: true },
        },
      );
    });
    onCleanup(() => mm.revert());
  }, root);
  const card = cards[at]!;
  return (
    <section className="zx-section overflow-x-clip">
      <SplitHeading className="zx-display zx-wrap text-center text-[length:var(--text-d1)]">One shoot. Every screen.</SplitHeading>
      <ul ref={root} className="zx-fan">
        {cards.map((c, i) => (
          <li key={c.name} style={{ zIndex: i === at ? 10 : 7 - Math.abs(i - 3) }}>
            <button type="button" aria-pressed={i === at} aria-label={`${c.name}. ${c.note}`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onClick={() => setAt(i)}>
              <Media folder={c.folder} n={c.n} sizes="(min-width: 900px) 18vw, 70vw" className="size-full" />
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-10 px-4 text-center" aria-hidden>
        <strong className="block text-[length:var(--text-lead)] font-semibold">{card.name}</strong>
        <span className="text-muted">{card.note}</span>
      </p>
    </section>
  );
}
