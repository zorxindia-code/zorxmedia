"use client";

import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import type { Service } from "@/lib/content/site";
import { isReduced } from "@/lib/motion/env";
import { gsap } from "@/lib/motion/gsap";
import { TransitionLink } from "@/providers/TransitionProvider";

export type RowProps = { service: Service; active: boolean };

/**
 * Letters as a window. Black type on a white sheet is blended with "screen" over
 * the media, so white stays white and only the glyphs can show a picture. The
 * media may be an image or a playing video. Nothing here changes layout.
 */
export function GlyphRow({ service, children, extras, root }: { service: Service; children: ReactNode; extras?: ReactNode; root: RefObject<HTMLAnchorElement | null> }) {
  return (
    <TransitionLink ref={root} href={`/services/${service.slug}`} data-hover-root className="zx-svc">
      <span className="zx-svc__word">
        <span className="zx-svc__glyphs">
          <span className="zx-svc__media" aria-hidden>
            {children}
          </span>
          <span className="zx-svc__sheet">{service.name}</span>
        </span>
        {extras && (
          <span className="zx-svc__extras" aria-hidden>
            {extras}
          </span>
        )}
      </span>
    </TransitionLink>
  );
}

type Tools = { $: (s: string) => HTMLElement; $$: (s: string) => HTMLElement[]; /** Stops loops and clocks before the exit plays. */ onStop: (fn: () => void) => void };

/**
 * enter() plays on activation and leave() returns to rest from wherever things
 * are, so quick passes between rows never jump. Tweens must use overwrite.
 */
export function useRow(active: boolean, root: RefObject<HTMLElement | null>, enter: (t: Tools) => void, leave: (t: Tools) => void) {
  const was = useRef(false);
  const stops = useRef<(() => void)[]>([]);
  const handlers = useRef({ enter, leave });
  useLayoutEffect(() => {
    handlers.current = { enter, leave };
  });
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || was.current === active) return;
    was.current = active;
    const tools: Tools = {
      $: (s) => el.querySelector<HTMLElement>(s)!,
      $$: (s) => [...el.querySelectorAll<HTMLElement>(s)],
      onStop: (fn) => stops.current.push(fn),
    };
    stops.current.splice(0).forEach((fn) => fn());
    if (isReduced()) {
      // Picture on, picture off. No movement, icons or flash.
      gsap.set(tools.$(".zx-svc__media"), { "--open": active ? 1 : 0 });
      el.toggleAttribute("data-still", active);
      return;
    }
    handlers.current[active ? "enter" : "leave"](tools);
  }, [active, root]);
  useLayoutEffect(() => {
    const el = root.current;
    const running = stops.current;
    return () => {
      running.splice(0).forEach((fn) => fn());
      was.current = false;
      if (el) gsap.killTweensOf(el.querySelectorAll("*"));
    };
  }, [root]);
}
