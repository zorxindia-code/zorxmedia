"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { playback, usePaused } from "@/lib/motion/playback";
import { TransitionLink } from "@/providers/TransitionProvider";

/** Fixed pill: pause control always, contact shortcut after the first screen. */
export function Dock() {
  const paused = usePaused();
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  useEffect(() => {
    const on = () => ref.current?.toggleAttribute("data-far", window.scrollY > window.innerHeight * 0.8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <div ref={ref} data-chrome className="zx-dock">
      <button type="button" onClick={playback.toggle} aria-pressed={paused} aria-label="Pause moving pictures">
        <span aria-hidden className={`zx-dock__icon ${paused ? "is-play" : ""}`} />
      </button>
      {pathname !== "/contact" && <TransitionLink href="/contact">Start a project</TransitionLink>}
    </div>
  );
}
