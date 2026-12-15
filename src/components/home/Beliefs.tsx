"use client";

import { useRef, useState } from "react";
import { Sticker } from "@/components/site/Sticker";
import { isReduced } from "@/lib/motion/env";

/** Temporary studio statements. Swap for real client quotes once approved. */
const lines = [
  { text: "If it needs explaining, it needs another cut", by: "On editing" },
  { text: "Light first. Lens second. Luck third", by: "On photography" },
  { text: "The best take is often the one after cut", by: "On directing" },
  { text: "Make it work on mute. Then make it sing", by: "On social" },
];

export function Beliefs() {
  const [at, setAt] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const go = (to: number) => {
    const next = (to + lines.length) % lines.length;
    const el = box.current;
    if (!el || isReduced()) return setAt(next);
    const dir = to > at ? 1 : -1;
    el.getAnimations().forEach((a) => a.cancel());
    el.animate([{}, { opacity: 0, translate: `${-5 * dir}% 0` }], { duration: 220, easing: "ease-in", fill: "forwards" }).finished.then(
      (a) => {
        setAt(next);
        a.cancel();
        el.animate([{ opacity: 0, translate: `${5 * dir}% 0` }, {}], { duration: 550, easing: "cubic-bezier(.22,1,.36,1)" });
      },
      () => {},
    );
  };
  const line = lines[at]!;
  return (
    <section className="zx-section zx-wrap zx-beliefs" aria-label="How we think">
      <Sticker name="rangefinder" className="zx-beliefs__sticker" />
      <div ref={box} aria-live="polite" className="zx-beliefs__line">
        <p className="zx-display text-[length:var(--text-d2)]">{line.text}</p>
        <p className="zx-label mt-8">{line.by}</p>
      </div>
      <div className="mt-10 flex items-center justify-center gap-4">
        <button type="button" className="zx-round" aria-label="Previous" onClick={() => go(at - 1)}>
          ←
        </button>
        <span className="min-w-14 text-center tabular-nums">
          {at + 1} / {lines.length}
        </span>
        <button type="button" className="zx-round" aria-label="Next" onClick={() => go(at + 1)}>
          →
        </button>
      </div>
    </section>
  );
}
