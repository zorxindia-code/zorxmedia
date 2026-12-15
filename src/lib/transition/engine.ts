import { ScrollTrigger } from "../motion/gsap";
import { isReduced, matches } from "../motion/env";
import { scroll } from "../motion/scroll";
import { media } from "../motion/tokens";
import { buildCard } from "./snapshot";

/**
 * Page transition engine.
 *
 * begin()  before the route changes: photograph the page, start the exit.
 * commit() in the layout effect after React swaps the page: start the entrance.
 * land()   everything back to normal. Every path ends here, and it is idempotent.
 *
 * The router is never blocked. If any of this fails, navigation still happens.
 */
export type Mode = "cut" | "fade" | "flight";
/** With `sweep`, the cover crosses the whole screen first: 1 from the right, -1 from the left. */
export type Flight = { id: string; media: HTMLElement; sweep?: 1 | -1 };
type Run = {
  mode: Mode;
  y: number;
  committed: boolean;
  outgoing: HTMLElement;
  flyer?: { el: HTMLElement; id: string; sweep?: 1 | -1 };
  label: string;
  startedAt: number;
  anims: Animation[];
  timers: number[];
  unlock: () => void;
};

// Reference rhythm (.30 / .42 / .28) with a slightly longer final growth for the curtain.
const SHRINK = 360;
const SLIDE = 504;
const GROW = 440;
const EASE_SCALE = "cubic-bezier(.65, 0, .35, 1)";
const EASE_SLIDE = "cubic-bezier(.7, 0, .25, 1)";
const FLIGHT = 850;
const SWEEP = 700;
const EASE_SWEEP = "cubic-bezier(.76, 0, .24, 1)";
const PENDING_LIMIT = 10_000;
/** Navigation faster than this shows no loader at all. */
const PATIENCE = 350;

let page: HTMLElement | null = null;
let stage: HTMLElement | null = null;
let run: Run | null = null;
const entered = new Set<() => void>();
const landed = new Set<() => void>();

const flush = (set: Set<() => void>) => {
  const list = [...set];
  set.clear();
  list.forEach((fn) => fn());
};
/** One loader for every kind of page change, reduced motion included. */
const loader = {
  timer: 0,
  set(on: boolean) {
    const el = document.querySelector<HTMLElement>("[data-page-loader]");
    el?.toggleAttribute("data-on", on);
    el?.setAttribute("aria-hidden", String(!on));
  },
  expect() {
    if (!loader.timer) loader.timer = window.setTimeout(() => loader.set(true), PATIENCE);
  },
  done() {
    clearTimeout(loader.timer);
    loader.timer = 0;
    loader.set(false);
  },
};
const chrome = () => [...document.querySelectorAll<HTMLElement>("[data-chrome]")];
const later = (r: Run, ms: number, fn: () => void) => r.timers.push(window.setTimeout(() => run === r && fn(), ms));
const at = (x: number, s: number) => `translate3d(${x}px, 0, 0) scale(${s})`;

function play(r: Run, el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
  const a = el.animate(frames, { fill: "both", ...options });
  a.finished.catch(() => {}); // cancelled on interruption, by design
  r.anims.push(a);
  return a;
}

export const transition = {
  attach(nextPage: HTMLElement, nextStage: HTMLElement) {
    page = nextPage;
    stage = nextStage;
    return () => {
      loader.done();
      transition.land();
      page = stage = null;
    };
  },

  get busy() {
    return run !== null;
  },
  /** The intro loader still covers the page. Everything that waits for a page change waits for it too. */
  get held() {
    return document.documentElement.dataset.intro !== undefined;
  },
  release(step: "entered" | "landed") {
    flush(step === "entered" ? entered : landed);
  },
  get pending() {
    return run !== null && !run.committed;
  },

  /** Scroll position the page now mounting will open at. */
  get incomingY() {
    return run && !run.committed ? run.y : window.scrollY;
  },

  begin({ y, from, flight, label, onStall }: { y: number; from: number; flight?: Flight; label: string; onStall: () => void }) {
    loader.expect();
    if (!page || !stage || isReduced() || document.hidden) return;

    if (run && !run.committed) {
      // Still waiting for the last route: keep the same snapshot, just retarget.
      run.y = y;
      run.label = label;
      if (run.flyer && run.flyer.id !== flight?.id) {
        run.flyer.el.remove();
        run.flyer = undefined;
        run.mode = "fade";
      }
      return;
    }
    if (run) transition.land();

    const mode: Mode = flight ? "flight" : matches(media.light) ? "fade" : "cut";
    const flightRect = flight?.media.getBoundingClientRect();
    const radius = flight ? getComputedStyle(flight.media).borderTopLeftRadius : "0px";
    const flightCopy = flight?.media;
    if (flightCopy) flightCopy.dataset.flying = "";
    const outgoing = buildCard(stage, page, from);
    const r: Run = { mode, label, y, committed: false, outgoing, startedAt: performance.now(), anims: [], timers: [], unlock: scroll.lock() };
    run = r;

    page.style.opacity = "0";
    page.style.pointerEvents = "none";
    // Opacity, not visibility: the real header keeps taking clicks and focus.
    chrome().forEach((el) => {
      el.style.opacity = "0";
      delete el.dataset.hidden;
    });

    if (mode === "cut") {
      outgoing.classList.add("is-outlined");
      play(r, outgoing, [{ transform: at(0, 1) }, { transform: at(0, 0.79) }], { duration: SHRINK, easing: EASE_SCALE });
    } else if (flight && flightRect) {
      const ghost = outgoing.querySelector<HTMLElement>("[data-flying]");
      const el = document.createElement("div");
      el.className = "zx-flyer";
      Object.assign(el.style, {
        left: `${flightRect.left}px`,
        top: `${flightRect.top}px`,
        width: `${flightRect.width}px`,
        height: `${flightRect.height}px`,
        borderRadius: radius,
      });
      if (ghost) {
        el.append(...[...ghost.childNodes].map((n) => n.cloneNode(true)));
        // cloneNode copies a canvas element but not its pixels.
        const from2 = ghost.querySelectorAll("canvas");
        el.querySelectorAll("canvas").forEach((c, i) => from2[i] && c.getContext("2d")?.drawImage(from2[i], 0, 0));
        // A sweep passes over the card; a flight lifts it out of the page.
        if (!flight.sweep) ghost.style.visibility = "hidden";
      }
      stage.append(el);
      r.flyer = { el, id: flight.id, sweep: flight.sweep };
      if (flight.sweep) {
        // The next cover wipes across at full size while this page is pushed aside.
        const from = flight.sweep;
        Object.assign(el.style, { left: "0px", top: "0px", width: `${window.innerWidth}px`, height: `${window.innerHeight}px`, borderRadius: "0px" });
        const shut = from > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)";
        play(r, el, [{ clipPath: shut }, { clipPath: "inset(0 0 0 0)" }], { duration: SWEEP, easing: EASE_SWEEP });
        play(r, outgoing, [{ transform: at(0, 1) }, { transform: at(-0.22 * from * window.innerWidth, 1) }], { duration: SWEEP, easing: EASE_SWEEP });
        const type = el.querySelector(".zx-pp__mask") ?? el.firstElementChild;
        if (type) play(r, type, [{ transform: `translate3d(${from * 34}vw, 0, 0)` }, { transform: "none" }], { duration: SWEEP + 120, easing: "cubic-bezier(.5, 0, .1, 1)" });
      } else {
        // Only the page recedes. Its copy of the header stays exactly over the real one, so the logo never doubles.
        play(r, outgoing, [{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: "ease-out" });
        const port = outgoing.querySelector(".zx-card__port");
        if (port) play(r, port, [{ transform: at(0, 1) }, { transform: at(0, 0.975) }], { duration: 420, easing: "ease-out" });
      }
    }
    if (flightCopy) delete flightCopy.dataset.flying;
    later(r, PENDING_LIMIT, onStall);
  },

  commit(y: number) {
    const r = run;
    loader.done();
    scroll.jump(y);
    if (!r || !page || !stage) {
      ScrollTrigger.refresh();
      return;
    }
    r.committed = true;
    r.timers.forEach(clearTimeout);
    r.timers = [];
    // Measure now, while the page is untransformed, so scenes open in position.
    ScrollTrigger.refresh();
    ScrollTrigger.getAll().forEach((t) => t.getTween()?.progress(1));
    page.style.pointerEvents = "";

    if (r.mode === "cut") enterCut(r, page, stage, y);
    else if (r.flyer && enterFlight(r, page, r.flyer)) return;
    else enterFade(r, page);
  },

  /** The route we left for never came (user went back first). */
  cancel() {
    loader.done();
    if (run && !run.committed) transition.land();
  },

  land() {
    const r = run;
    if (!r) return;
    run = null;
    r.timers.forEach(clearTimeout);
    r.anims.forEach((a) => a.cancel());
    if (page) {
      page.removeAttribute("style");
      page.querySelectorAll<HTMLElement>("[data-flight-target]").forEach((el) => (el.style.visibility = ""));
    }
    chrome().forEach((el) => (el.style.opacity = ""));
    stage?.replaceChildren();
    r.unlock();
    flush(entered);
    if (r.committed) ScrollTrigger.refresh();
    flush(landed);
  },

  /** Run once the incoming page is in view; immediately if nothing is running. */
  whenEntered(fn: () => void) {
    if (!run && !transition.held) fn();
    else entered.add(fn);
    return () => void entered.delete(fn);
  },
  /** Run once the page is at rest and can be measured. */
  whenLanded(fn: () => void) {
    if (!run && !transition.held) fn();
    else landed.add(fn);
    return () => void landed.delete(fn);
  },
};

function enterCut(r: Run, page: HTMLElement, stage: HTMLElement, y: number) {
  const w = document.documentElement.clientWidth;
  const h = window.innerHeight;
  const wait = Math.max(0, SHRINK - (performance.now() - r.startedAt));
  const frame = buildCard(stage, null, 0);
  frame.classList.add("is-outlined", "is-frame");
  // The page arrives behind a black curtain carrying its name, which lifts as it grows.
  const curtain = document.createElement("div");
  curtain.className = "zx-curtain";
  const name = document.createElement("span");
  name.textContent = r.label;
  curtain.append(name);
  frame.append(curtain);
  const lift = { duration: 560, delay: wait + SLIDE - 70, easing: EASE_SWEEP };
  play(r, curtain, [{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 100% 0)" }], lift);
  play(r, name, [{ transform: "none" }, { transform: "translateY(-60%)" }], lift);

  page.style.opacity = "";
  page.style.transformOrigin = `50% ${y + h / 2}px`;
  page.style.clipPath = `inset(${y}px 0 ${page.offsetHeight - y - h}px 0)`;

  play(r, r.outgoing, [{ transform: at(0, 0.79) }, { transform: at(-0.925 * w, 0.79) }], { duration: SLIDE, delay: wait, easing: EASE_SLIDE, fill: "forwards" });
  const frames: Keyframe[] = [
    { transform: at(0.9005 * w, 0.7354), easing: EASE_SLIDE },
    { transform: at(0, 0.776), offset: SLIDE / (SLIDE + GROW), easing: EASE_SCALE },
    { transform: at(0, 1) },
  ];
  const options = { duration: SLIDE + GROW, delay: wait };
  play(r, frame, frames, options);
  const last = play(r, page, frames, options);
  later(r, wait + SLIDE + 60, () => flush(entered));
  last.finished.then(() => run === r && transition.land(), () => {});
  later(r, wait + SLIDE + GROW + 1500, transition.land);
}

function enterFade(r: Run, page: HTMLElement) {
  const now = getComputedStyle(r.outgoing).opacity; // may already be fading after a flight fell through
  play(r, r.outgoing, [{ opacity: now }, { opacity: 0 }], { duration: 180, easing: "ease-in" });
  page.style.opacity = "";
  const opts = { duration: 280, delay: 140, easing: "ease-out" };
  chrome().forEach((el) => (el.style.opacity = ""));
  const last = play(r, page, [{ opacity: 0, transform: "translateY(20px)" }, { opacity: 1, transform: "none" }], { ...opts, duration: 380, easing: "cubic-bezier(.22, 1, .36, 1)" });
  later(r, 160, () => flush(entered));
  last.finished.then(() => run === r && transition.land(), () => {});
  later(r, 1500, transition.land);
}

function enterFlight(r: Run, page: HTMLElement, flyer: NonNullable<Run["flyer"]>) {
  const target = page.querySelector<HTMLElement>(`[data-flight-target="${CSS.escape(flyer.id)}"]`);
  if (!target) return false;
  const to = target.getBoundingClientRect();
  const radius = getComputedStyle(target).borderTopLeftRadius;
  const s = flyer.el.style;
  target.style.visibility = "hidden";
  page.style.opacity = "";
  chrome().forEach((el) => (el.style.opacity = ""));
  // A sweep must cover the screen before it can shrink into the new page.
  const wait = flyer.sweep ? Math.max(0, SWEEP + 60 - (performance.now() - r.startedAt)) : 0;
  if (flyer.sweep) later(r, wait, () => (r.outgoing.style.visibility = "hidden"));
  else play(r, page, [{ opacity: 0 }, { opacity: 1 }], { duration: 380, delay: FLIGHT * 0.62, easing: "ease-out" });
  later(r, wait + FLIGHT * 0.84, () => flush(entered));
  // One small fixed element, so animating its box is cheap and keeps the crop true.
  const fly = play(
    r,
    flyer.el,
    [
      { left: s.left, top: s.top, width: s.width, height: s.height, borderRadius: s.borderRadius },
      { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px`, borderRadius: radius },
    ],
    { duration: FLIGHT, delay: wait, easing: EASE_SWEEP },
  );
  fly.finished.then(async () => {
    if (run !== r) return;
    // Hold the flyer until the real hero can paint, then swap with no gap.
    target.style.visibility = "";
    const img = target.querySelector("img");
    await Promise.race([img?.decode().catch(() => {}), new Promise((ok) => setTimeout(ok, 900))]);
    if (run === r) requestAnimationFrame(() => run === r && transition.land());
  }, () => {});
  later(r, wait + FLIGHT + 2500, transition.land);
  return true;
}
