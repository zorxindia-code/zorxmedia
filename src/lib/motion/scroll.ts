import type Lenis from "lenis";
import { gsap, ScrollTrigger } from "./gsap";
import { isReduced, matches } from "./env";
import { media, SCRUB } from "./tokens";

/**
 * Single owner of page scrolling. Native scroll is the production default (see
 * PHASE_1_REPORT.md for the measurements). Lenis stays available to the lab
 * only, loaded on demand, so it costs production visitors nothing.
 */
export type ScrollMode = "native" | "lenis";

let lenis: Lenis | null = null;
let tick: ((time: number) => void) | null = null;
let wanted: ScrollMode = "native";
let locks = 0;

const KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);
function block(e: Event) {
  if (e instanceof KeyboardEvent) {
    const t = e.target as HTMLElement | null;
    // Space must still activate controls, and typing must still work.
    if (!KEYS.has(e.key) || t?.closest("input, textarea, select, button, a, [contenteditable]")) return;
  }
  if (e.cancelable) e.preventDefault();
  e.stopImmediatePropagation();
}
const BLOCKED = ["wheel", "touchmove", "keydown"] as const;

export const scroll = {
  get mode(): ScrollMode {
    return lenis ? "lenis" : "native";
  },

  /** Lenis already smooths, so scrub must follow it exactly. */
  get scrub(): number | true {
    return lenis ? true : SCRUB;
  },

  /** `force` is for measuring Lenis on touch; nothing in production uses it. */
  async use(mode: ScrollMode, force = false) {
    wanted = mode;
    if (mode === "native") {
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
      lenis = tick = null;
      gsap.ticker.lagSmoothing(500, 33);
      return;
    }
    if (lenis || isReduced() || (!force && !matches(media.hover))) return;
    const { default: LenisClass } = await import("lenis");
    if (wanted !== "lenis" || lenis) return;
    const instance = new LenisClass({ lerp: 0.1 });
    instance.on("scroll", ScrollTrigger.update);
    tick = (time) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    lenis = instance;
  },

  jump(y: number) {
    lenis?.reset(); // otherwise it carries on to its old target after the jump
    window.scrollTo({ top: y, left: 0, behavior: "instant" });
    lenis?.resize();
  },

  glide(y: number) {
    if (lenis) lenis.scrollTo(y);
    else window.scrollTo({ top: y, behavior: isReduced() ? "instant" : "smooth" });
  },

  /** Returns its own release function; safe to call more than once. */
  lock() {
    lenis?.reset();
    if (locks++ === 0) for (const t of BLOCKED) window.addEventListener(t, block, { capture: true, passive: false });
    let held = true;
    return () => {
      if (!held) return;
      held = false;
      if (--locks === 0) for (const t of BLOCKED) window.removeEventListener(t, block, { capture: true });
    };
  },
};
