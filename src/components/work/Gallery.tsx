"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ProjectPlaceholder } from "./ProjectPlaceholder";
import { isReduced } from "@/lib/motion/env";

/** Native scroll-snap strip, so touch and trackpad work without a library. */
export function Gallery({ images, number, title }: { images: string[]; number: number; title: string }) {
  const track = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const count = images.length || 4;
  const go = (to: number) => {
    const el = track.current?.children[to] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: isReduced() ? "instant" : "smooth", block: "nearest", inline: "center" });
  };
  return (
    <div>
      <ul
        ref={track}
        className="zx-gallery"
        tabIndex={0}
        aria-label={`${title} gallery`}
        onScroll={(e) => {
          const el = e.currentTarget;
          const mid = el.scrollLeft + el.clientWidth / 2;
          const next = [...el.children].findIndex((c) => (c as HTMLElement).offsetLeft + (c as HTMLElement).offsetWidth > mid);
          if (next >= 0 && next !== at) setAt(next);
        }}
      >
        {Array.from({ length: count }, (_, i) => (
          <li key={i} className={i % 2 ? "is-tall" : ""}>
            {images[i] ? <Image src={images[i]} alt={`${title}, picture ${i + 1}`} fill sizes="(min-width: 900px) 60vw, 85vw" className="object-cover" /> : <ProjectPlaceholder number={number + i} label={`Image ${i + 1}`} />}
          </li>
        ))}
      </ul>
      <div className="mt-6 flex items-center justify-center gap-4">
        <button type="button" className="zx-round" aria-label="Previous picture" disabled={at === 0} onClick={() => go(at - 1)}>
          ←
        </button>
        <span className="min-w-14 text-center tabular-nums">
          {at + 1} / {count}
        </span>
        <button type="button" className="zx-round" aria-label="Next picture" disabled={at === count - 1} onClick={() => go(at + 1)}>
          →
        </button>
      </div>
    </div>
  );
}
