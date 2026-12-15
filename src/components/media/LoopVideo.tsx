"use client";

import { useEffect, useRef } from "react";
import { isReduced, matches } from "@/lib/motion/env";
import { playback } from "@/lib/motion/playback";
import { media } from "@/lib/motion/tokens";

export type LoopVideoProps = {
  desktop: string;
  phone?: string;
  poster?: string;
  className?: string;
  /** "hover" plays only while the nearest [data-hover-root] is hovered or focused. */
  when?: "visible" | "hover";
};

/** One registry decides who plays, so the limit holds across the whole page. */
const candidates = new Map<HTMLVideoElement, number>();
const limit = () => (matches(media.light) ? 1 : 3);

/** Browsers may refuse autoplay (an iPhone in Low Power Mode does) but allow it from a touch or key press. */
const TOUCHES = ["pointerup", "touchend", "keydown"] as const;
let waiting = false;
function onNextTouch() {
  if (waiting) return;
  waiting = true;
  const again = () => {
    waiting = false;
    TOUCHES.forEach((t) => window.removeEventListener(t, again, true));
    settle();
  };
  TOUCHES.forEach((t) => window.addEventListener(t, again, true));
}

function settle() {
  const ranked = [...candidates].filter(([, r]) => r > 0).sort((a, b) => b[1] - a[1]).slice(0, limit());
  const keep = new Set(document.hidden || playback.paused ? [] : ranked.map(([v]) => v));
  candidates.forEach((_, v) => {
    if (keep.has(v)) v.play().catch((e: DOMException) => e.name === "NotAllowedError" && onNextTouch());
    else if (!v.paused) v.pause();
  });
}

if (typeof window !== "undefined") playback.subscribe(settle);

const saveData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

/** Muted, decorative loop. Fetches nothing until it is close to the viewport. */
export function LoopVideo({ desktop, phone, poster, className, when = "visible" }: LoopVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video || isReduced() || saveData()) return;
    const src = phone && matches("(max-width: 699px)") ? phone : desktop;
    // React sets only the property. Some in-app browsers look for the attribute before allowing autoplay.
    video.setAttribute("muted", "");
    const load = () => {
      if (!video.src) video.src = src;
    };
    const hover = when === "hover" && matches(media.hover);
    const root = hover ? video.closest<HTMLElement>("[data-hover-root]") : null;

    if (root) {
      // Priority 2 outranks any visibility ratio.
      const on = () => {
        load();
        candidates.set(video, 2);
        settle();
        video.dataset.on = "";
      };
      const off = () => {
        candidates.set(video, 0);
        settle();
        delete video.dataset.on;
      };
      root.addEventListener("pointerenter", on);
      root.addEventListener("pointerleave", off);
      root.addEventListener("focusin", on);
      root.addEventListener("focusout", off);
      return () => {
        root.removeEventListener("pointerenter", on);
        root.removeEventListener("pointerleave", off);
        root.removeEventListener("focusin", on);
        root.removeEventListener("focusout", off);
        candidates.delete(video);
        video.pause();
      };
    }

    const near = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      load();
      near.disconnect();
    }, { rootMargin: "50% 0px" });
    const seen = new IntersectionObserver(([e]) => {
      const ratio = e?.isIntersecting ? e.intersectionRatio : 0;
      // The observers can report in either order, and play() before there is a source never recovers.
      if (ratio > 0) load();
      candidates.set(video, ratio >= 0.25 || (e && e.boundingClientRect.height > innerHeight * 0.7) ? ratio : 0);
      if (when === "hover") video.toggleAttribute("data-on", ratio >= 0.25);
      settle();
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    near.observe(video);
    seen.observe(video);
    document.addEventListener("visibilitychange", settle);
    return () => {
      near.disconnect();
      seen.disconnect();
      document.removeEventListener("visibilitychange", settle);
      candidates.delete(video);
      video.pause();
      settle();
    };
  }, [desktop, phone, when]);

  return <video ref={ref} className={className} poster={poster} onPlaying={(e) => (e.currentTarget.dataset.live = "")} muted loop playsInline preload="none" aria-hidden tabIndex={-1} />;
}
