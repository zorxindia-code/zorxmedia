"use client";

import { useCallback } from "react";
import { Media } from "@/components/media/Media";
import { Scene } from "@/components/motion/Scene";
import { Logo } from "@/components/site/Logo";
import { projects } from "@/lib/content/site";
import type { gsap } from "@/lib/motion/gsap";
import { clamp01, easeInOutCubic, lerpRect, placeRect, rectOf, type Rect } from "@/lib/motion/rect";

/**
 * Pictures run behind the logo, then one grows out of its middle tile.
 * Not rendered for now. To restore: <LogoBridge /> between ServiceRows and Featured in app/page.tsx.
 */
export function LogoBridge() {
  const build = useCallback((tl: gsap.core.Timeline, stage: HTMLElement) => {
    const strip = stage.querySelector<HTMLElement>(".zx-bridge__strip")!;
    const frame = stage.querySelector<HTMLElement>(".zx-bridge__frame")!;
    const logo = stage.querySelector<HTMLElement>(".zx-bridge__logo")!;
    let box: { base: Rect; tile: Rect; radius: number } | null = null;
    const draw = (t: number) => {
      if (!box) {
        frame.style.transform = frame.style.clipPath = "";
        const l = rectOf(logo, stage);
        // The middle tile of the artwork: x 655 to 1265 of 1920, y 0 to 609 of 774.
        box = {
          base: rectOf(frame, stage),
          tile: { x: l.x + l.w * 0.3415, y: l.y, w: l.w * 0.317, h: l.h * 0.787 },
          radius: parseFloat(getComputedStyle(frame).borderTopLeftRadius),
        };
      }
      const grow = easeInOutCubic(clamp01((t - 0.55) / 0.37));
      placeRect(frame, box.base, lerpRect(box.tile, box.base, grow), box.radius * grow);
      frame.style.opacity = String(clamp01((t - 0.5) / 0.05));
    };
    const state = { t: 0 };
    tl.fromTo(state, { t: 0 }, { t: 1, duration: 1, onUpdate: () => draw(state.t) }, 0)
      .fromTo(strip, { x: () => window.innerWidth * 0.75 }, { x: () => window.innerWidth * 0.2 - strip.scrollWidth, duration: 0.62 }, 0)
      .fromTo(logo, { scale: 1 }, { scale: 0.94, opacity: 0, duration: 0.3 }, 0.62);
    const observer = new ResizeObserver(() => {
      box = null;
      draw(state.t);
    });
    observer.observe(stage);
    draw(0);
    return () => {
      observer.disconnect();
      frame.removeAttribute("style");
    };
  }, []);

  return (
    <Scene length={2} build={build} label="ZORX Media" className="zx-bridge">
      <p className="zx-label zx-bridge__a">Video · Photography</p>
      <p className="zx-label zx-bridge__b">Drone · Social Media</p>
      <div className="zx-bridge__strip" aria-hidden>
        {[...projects, ...projects.slice(0, 3)].map((p, i) => (
          <Media key={i} folder={`projects/${p.slug}`} n={(i % 3) + 2} sizes="20vw" className={i % 3 === 1 ? "is-tall" : ""} />
        ))}
      </div>
      <div className="zx-bridge__logo">
        <Logo />
      </div>
      <Media folder="site/bridge" motion="visible" sizes="92vw" className="zx-bridge__frame" />
    </Scene>
  );
}
