"use client";

import { useEffect, useRef, useState } from "react";
import { services } from "@/lib/content/site";
import { matches } from "@/lib/motion/env";
import { media } from "@/lib/motion/tokens";
import { DroneRow } from "./services/DroneRow";
import { PhotoRow } from "./services/PhotoRow";
import { SocialRow } from "./services/SocialRow";
import { VideoRow } from "./services/VideoRow";

const rows = { film: VideoRow, photography: PhotoRow, aerial: DroneRow, social: SocialRow } as const;

/**
 * One row is active at a time: under the pointer, focused by keyboard, or on
 * touch screens the one crossing the middle of the screen. Taps just navigate.
 */
export function ServiceRows() {
  const [active, setActive] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (matches(media.hover)) return;
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          const slug = (e.target as HTMLElement).dataset.slug!;
          setActive((now) => (e.isIntersecting ? slug : now === slug ? null : now));
        }),
      { rootMargin: "-46% 0px -46% 0px" },
    );
    [...list.current!.children].forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <section className="zx-section">
      <h2 className="zx-label text-center">What we make</h2>
      <ul ref={list} className="zx-services">
        {services.map((s) => {
          const Row = rows[s.slug as keyof typeof rows];
          return (
            <li
              key={s.slug}
              data-slug={s.slug}
              data-active={active === s.slug ? "" : undefined}
              onPointerEnter={(e) => e.pointerType === "mouse" && setActive(s.slug)}
              onPointerLeave={(e) => e.pointerType === "mouse" && setActive((now) => (now === s.slug ? null : now))}
              onFocus={(e) => e.target.matches(":focus-visible") && setActive(s.slug)}
              onBlur={() => setActive((now) => (now === s.slug ? null : now))}
            >
              <Row service={s} active={active === s.slug} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
