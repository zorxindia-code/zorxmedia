"use client";

import { useCallback, useRef } from "react";
import { Media } from "@/components/media/Media";
import { Scene } from "@/components/motion/Scene";
import { SplitHeading } from "@/components/motion/SplitHeading";
import { Sticker } from "@/components/site/Sticker";
import type { Service } from "@/lib/content/site";
import { gsap } from "@/lib/motion/gsap";
import { scroll } from "@/lib/motion/scroll";
import { useMotion } from "@/lib/motion/useMotion";

function Head({ set }: { set: Service["set"] }) {
  return (
    <div className="zx-wrap zx-set__head">
      <SplitHeading className="zx-display text-[length:var(--text-d2)]">{set.heading}</SplitHeading>
      <p className="zx-lead max-w-[26rem] text-muted">{set.text}</p>
    </div>
  );
}

const stages = [
  { name: "Listen", text: "Goals, audience, limits." },
  { name: "Write", text: "One idea, agreed on paper." },
  { name: "Plan", text: "People, places, light, time." },
  { name: "Shoot", text: "The day itself." },
  { name: "Finish", text: "Edit, colour, sound, delivery." },
];

/** Cards travel sideways while the page scrolls down. */
function Stages({ set }: { set: Service["set"] }) {
  const build = useCallback((tl: gsap.core.Timeline, stage: HTMLElement) => {
    const track = stage.querySelector<HTMLElement>(".zx-stages")!;
    tl.fromTo(track, { x: 0 }, { x: () => Math.min(0, window.innerWidth - track.scrollWidth), duration: 1 }, 0);
  }, []);
  return (
    <Scene length={1.6} build={build} label={set.heading} className="zx-set is-scene">
      <Head set={set} />
      <ol className="zx-stages">
        {stages.map((s, i) => (
          <li key={s.name}>
            <Media folder="services/film" n={i + 2} sizes="(min-width: 900px) 34vw, 80vw" className="aspect-[4/3]" />
            <h3 className="zx-display mt-5 text-[length:var(--text-d4)]">
              {i + 1}. {s.name}
            </h3>
            <p className="text-muted">{s.text}</p>
          </li>
        ))}
      </ol>
    </Scene>
  );
}

/** Three tilted columns drifting in opposite directions. */
function Wall({ set }: { set: Service["set"] }) {
  const ref = useRef<HTMLDivElement>(null);
  useMotion((el) => {
    [...el.children].forEach((c, i) =>
      gsap.fromTo(c, { yPercent: i % 2 ? -16 : 4 }, { yPercent: i % 2 ? 4 : -16, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: scroll.scrub } }),
    );
  }, ref);
  const pics = [
    ["services/photography", 2], ["projects/last-light", 2], ["services/photography", 4], ["projects/glass-city", 1],
    ["services/photography", 3], ["projects/neon-night", 1], ["projects/low-rider", 1], ["services/photography", 6],
    ["projects/red-dunes", 1], ["services/photography", 5], ["projects/amber-stage", 4], ["projects/street-motion", 1],
  ] as const;
  return (
    <section className="zx-set pt-[var(--section)]">
      <Head set={set} />
      <div className="zx-wall">
        <div ref={ref} className="zx-wall__tilt">
          {[0, 1, 2, 3].map((c) => (
            <div key={c}>
              {pics.slice(c * 3, c * 3 + 3).map(([folder, n], i) => (
                <Media key={folder + n} folder={folder} n={n} tall={(i + c) % 2 === 0} sizes="(min-width: 900px) 28vw, 45vw" className={(i + c) % 2 === 0 ? "aspect-[3/4]" : "aspect-[4/3]"} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** A drone follows the planned route as the page scrolls. */
function Flight({ set }: { set: Service["set"] }) {
  const ref = useRef<HTMLDivElement>(null);
  useMotion((el) => {
    const line = el.querySelector<SVGPathElement>("[data-line]")!;
    const craft = el.querySelector<HTMLElement>(".zx-flight__craft")!;
    const total = line.getTotalLength();
    const state = { t: 0.02 };
    const draw = () => {
      const p = line.getPointAtLength(total * state.t);
      craft.style.left = `${p.x / 10}%`;
      craft.style.top = `${p.y / 4}%`;
      line.style.strokeDasharray = `${total * state.t} ${total}`;
    };
    draw();
    gsap.to(state, { t: 0.98, ease: "none", onUpdate: draw, scrollTrigger: { trigger: el, start: "top 75%", end: "bottom 45%", scrub: scroll.scrub } });
  }, ref);
  const d = "M40 330 C 220 330, 260 70, 470 90 S 700 300, 960 60";
  return (
    <section className="zx-set pt-[var(--section)]">
      <Head set={set} />
      <div className="zx-wrap">
        <div ref={ref} className="zx-flight">
          <svg viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden>
            <path d={d} className="zx-flight__plan" />
            <path d={d} data-line className="zx-flight__flown" />
          </svg>
          <div className="zx-flight__craft">
            <Sticker name="drone" />
          </div>
          <ul>
            {["Route", "Light", "Weather", "Permission"].map((x) => (
              <li key={x} className="zx-tag">
                {x}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

const shapes = [
  { label: "16:9", use: "Film and web", w: 16, h: 9 },
  { label: "1:1", use: "Grid", w: 1, h: 1 },
  { label: "4:5", use: "Feed", w: 4, h: 5 },
  { label: "9:16", use: "Stories and reels", w: 9, h: 16 },
];

/** One picture, re-cropped live from wide to vertical. */
function Formats({ set }: { set: Service["set"] }) {
  const build = useCallback((tl: gsap.core.Timeline, stage: HTMLElement) => {
    const area = stage.querySelector<HTMLElement>(".zx-formats__area")!;
    const frame = stage.querySelector<HTMLElement>(".zx-formats__frame")!;
    const tags = [...stage.querySelectorAll<HTMLElement>(".zx-formats__tags > li")];
    const inset = (s: (typeof shapes)[number]) => {
      const k = Math.min(area.clientWidth / s.w, area.clientHeight / s.h);
      const x = (area.clientWidth - s.w * k) / 2;
      const y = (area.clientHeight - s.h * k) / 2;
      return `inset(${y}px ${x}px ${y}px ${x}px round 24px)`;
    };
    tl.set(frame, { clipPath: () => inset(shapes[0]!) }, 0);
    shapes.slice(1).forEach((s, i) => {
      tl.fromTo(frame, { clipPath: () => inset(shapes[i]!) }, { clipPath: () => inset(s), duration: 0.2, ease: "power2.inOut", immediateRender: false }, 0.12 + i * 0.28);
    });
    const mark = { t: 0 };
    tl.to(mark, { t: 1, duration: 1, onUpdate: () => tags.forEach((el, i) => el.toggleAttribute("data-on", i === Math.min(3, Math.max(0, Math.floor((mark.t + 0.06) / 0.28))))) }, 0);
    tags[0]!.toggleAttribute("data-on", true);
  }, []);
  return (
    <Scene length={1.8} build={build} label={set.heading} className="zx-set is-scene">
      <Head set={set} />
      <div className="zx-formats zx-wrap">
        <div className="zx-formats__area">
          <Media folder="services/social" n={3} sizes="80vw" className="zx-formats__frame" />
        </div>
        <ul className="zx-formats__tags">
          {shapes.map((s) => (
            <li key={s.label}>
              <strong>{s.label}</strong> {s.use}
            </li>
          ))}
        </ul>
      </div>
    </Scene>
  );
}

const kinds = { stages: Stages, wall: Wall, flight: Flight, formats: Formats };
export function SetPiece({ set }: { set: Service["set"] }) {
  const Kind = kinds[set.kind];
  return <Kind set={set} />;
}
