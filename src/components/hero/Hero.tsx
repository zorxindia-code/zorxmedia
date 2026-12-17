"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DragStickers } from "./DragStickers";
import { ObjectTrail, type TrailHandle } from "@/components/motion/ObjectTrail";
import { Scene } from "@/components/motion/Scene";
import { Media } from "@/components/media/Media";
import { showreel } from "@/lib/content/site";
import { gsap } from "@/lib/motion/gsap";
import { measureH } from "@/lib/motion/glyph";
import { clamp01, easeInOutCubic, lerp, lerpRect, placeRect, placeShape, rectOf, type Rect } from "@/lib/motion/rect";
import { ease } from "@/lib/motion/tokens";
import { useMotion } from "@/lib/motion/useMotion";
import { transition } from "@/lib/transition/engine";
import { useFilm } from "@/providers/MediaProvider";

const letters = (word: string) =>
  [...word].map((c, i) => (
    <span key={i} className="zx-ch-mask">
      <span className="zx-letter">{c}</span>
    </span>
  ));

/**
 * One scroll timeline for the whole stage, in fractions of the scene.
 * T and E retract; the H of THE becomes the frame, stretches open, lets the
 * reel show through, loses its notches and grows into the landscape reel;
 * the frame then narrows onto its portrait panel, lands, and only then does
 * anything around it appear. Every value is a function of scroll position,
 * so reversing retraces it exactly.
 */
const T = {
  retract: [0, 0.08],
  take: 0.05, // the frame, drawn as the H, replaces the letter
  stretch: [0.05, 0.18],
  ink: [0.17, 0.28], // the H's ink clears and the reel shows through it
  close: [0.2, 0.31], // the notches above and below the crossbar close
  open: [0.18, 0.38], // the H grows into the landscape frame
  narrow: 0.46,
  land: 0.76,
  swap: 0.78,
  reveal: 0.8,
  done: 0.97,
} as const;
const span01 = (t: number, [a, b]: readonly [number, number]) => clamp01((t - a) / (b - a));

/**
 * Text, lines and stickers come in on the same scrubbed timeline, after the frame
 * has landed. Reversing hides them all before the frame starts to widen again.
 */
function reveal(tl: gsap.core.Timeline, root: HTMLElement) {
  const at = (f: number) => T.reveal + (T.done - T.reveal) * f;
  const span = (a: number, b: number) => (T.done - T.reveal) * (b - a);
  const lines = root.querySelectorAll(".zx-studio__line");
  const pins = root.querySelectorAll(".zx-pin__turn");
  // A staggered tween renders its start state early for the first target only,
  // so every sticker is hidden here, before the hero is ever shown.
  gsap.set(pins, { scale: 0.3, autoAlpha: 0 });
  tl.fromTo(lines, { scaleX: 0, autoAlpha: 0 }, { scaleX: 1, autoAlpha: 1, duration: span(0, 0.45), ease: "power2.out", immediateRender: true }, at(0))
    .fromTo(root.querySelector(".zx-hero__intro"), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: span(0.1, 0.65), ease: "power2.out", immediateRender: true }, at(0.1))
    .fromTo(root.querySelector(".zx-hero__note"), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: span(0.3, 0.8), ease: "power2.out", immediateRender: true }, at(0.3))
    .fromTo(pins, { scale: 0.3, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: span(0.2, 0.75), ease: "back.out(1.6)", stagger: span(0, 0.25), immediateRender: true }, at(0.2));
  tl.set({}, {}, 1);
}

/** Lines, caption and stickers arrive, in real time, so stopping mid-scroll never leaves a line half drawn. */
function settle(tl: gsap.core.Timeline, root: HTMLElement) {
  const at = 0;
  const unit = 0.55;
  // Hidden from the start: only the first tween of a stagger renders early by itself.
  gsap.set(root.querySelectorAll(".zx-pin__turn"), { scale: 0.3, autoAlpha: 0 });
  tl.fromTo(root.querySelector(".is-left"), { scaleX: 0 }, { scaleX: 1, duration: unit, ease: "power2.in" }, at)
    .fromTo(root.querySelector(".is-right"), { scaleX: 0 }, { scaleX: 1, duration: unit * 0.6, ease: "power2.out" }, at + unit)
    .fromTo(root.querySelector(".zx-hero__note"), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: unit * 0.6, ease: "power2.out" }, at + unit * 1.1)
    .fromTo(root.querySelectorAll(".zx-pin__turn"), { scale: 0.3, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: unit * 0.8, ease: "back.out(1.8)", stagger: unit * 0.3 }, at + unit * 0.4);
}

export function Hero() {
  const stage = useRef<HTMLDivElement>(null);
  const studio = useRef<HTMLDivElement>(null);
  const trail = useRef<TrailHandle>(null);
  const progress = useRef(0);
  const openFilm = useFilm();
  const [hint, setHint] = useState(true);

  // Open with a few objects already in play, once the page is in view and at rest.
  useEffect(() => {
    const timers: number[] = [];
    const count = window.innerWidth < 900 ? 3 : 7;
    const off = transition.whenLanded(() => {
      for (let i = 0; i < count; i++)
        timers.push(
          window.setTimeout(() => {
            const root = stage.current;
            if (!root || window.scrollY > 40) return;
            const p = i / (count - 1);
            trail.current?.stamp(root.clientWidth * lerp(0.24, 0.76, p), window.innerHeight * (0.37 + Math.sin(p * Math.PI * 2.2) * 0.1));
          }, 150 + i * 90),
        );
    });
    return () => {
      off();
      timers.forEach(clearTimeout);
    };
  }, []);

  // Arriving from another page or from under the intro loader: the headline rolls in.
  useMotion((root, { entered }) => {
    if (!(transition.busy || transition.held) || transition.incomingY > 0) return;
    const roll = gsap.from(root.querySelectorAll(".zx-letter"), { yPercent: 140, duration: 1, ease: ease.out, stagger: 0.05, paused: true, clearProps: "transform" });
    entered(() => roll.play());
  }, stage);

  // Phones and small tablets have no pinned scene, so the section arrives on its own.
  useMotion((root) => {
    const mm = gsap.matchMedia();
    mm.add("(max-width: 899px)", () => {
      gsap.from(root.querySelector(".zx-hero__intro"), { autoAlpha: 0, y: 30, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: root, start: "top 80%" } });
      settle(gsap.timeline({ scrollTrigger: { trigger: root.querySelector(".zx-hero__frame"), start: "top 55%" } }), root);
    });
  }, studio);

  useEffect(() => {
    const root = stage.current;
    const seen = () => setHint(false);
    root?.addEventListener("zx:stamp", seen);
    return () => root?.removeEventListener("zx:stamp", seen);
  }, []);

  const build = useCallback((tl: gsap.core.Timeline, root: HTMLElement) => {
    const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
    const frame = $(".zx-hero__frame");
    const ink = $(".zx-hero__ink");
    const title = $(".zx-hero__title");
    const words = [...root.querySelectorAll<HTMLElement>(".zx-word:not(.zx-the)")] as [HTMLElement, HTMLElement];
    const left = [...words[0].querySelectorAll<HTMLElement>(".zx-ch-mask")].reverse();
    const right = [...words[1].querySelectorAll<HTMLElement>(".zx-ch-mask")];
    const [tee, aitch, ee] = [...root.querySelectorAll<HTMLElement>(".zx-the > .zx-ch-mask")] as [HTMLElement, HTMLElement, HTMLElement];
    const moved = [frame, ...words, ...left, ...right, tee, aitch, ee];
    type Box = { base: Rect; glyph: Rect; wide: Rect; stem: number; bar: [number, number]; big: number; tw: number; ew: number };
    let box: Box | null = null;

    // All positions come from real layout and the real glyph, so any size or zoom works.
    const measure = (): Box | null => {
      moved.forEach((el) => {
        el.style.transform = el.style.clipPath = el.style.opacity = el.style.visibility = "";
      });
      const cs = getComputedStyle(title);
      const shape = measureH({ weight: cs.fontWeight, family: cs.fontFamily });
      if (!shape) return null;
      const fs = parseFloat(cs.fontSize) * (rectOf(title, root).w / title.offsetWidth || 1);
      // From layout offsets inside the letter's mask, so the opening letter roll
      // (a transform on the letter) can never shift the measurement.
      const mask = rectOf(aitch, root);
      const mark = $(".zx-hero__baseline");
      const letter = { x: mask.x + (aitch.firstElementChild as HTMLElement).offsetLeft - aitch.offsetLeft };
      const baseline = mask.y + mark.offsetTop - aitch.offsetTop;
      const glyph = { x: letter.x + shape.left * fs, y: baseline + shape.top * fs, w: (shape.right - shape.left) * fs, h: -shape.top * fs };
      // Stretched: taller, and much wider, so the stems visibly part.
      const wide = { w: glyph.w * 2.6, h: glyph.h * 1.7, x: 0, y: 0 };
      wide.x = glyph.x + glyph.w / 2 - wide.w / 2;
      wide.y = glyph.y + glyph.h / 2 - wide.h / 2;
      return {
        base: rectOf(frame, root),
        glyph,
        wide,
        stem: shape.stem * fs,
        bar: [(shape.barTop - shape.top) / -shape.top, (shape.barBottom - shape.top) / -shape.top],
        big: parseFloat(getComputedStyle(frame).borderTopLeftRadius),
        tw: rectOf(tee, root).w,
        ew: rectOf(ee, root).w,
      };
    };
    ink.style.background = getComputedStyle(title).color;
    reveal(tl, root);

    // The frame narrows onto the middle panel of the landscape video, which is the reel
    // itself. The portrait video then takes over at the same moment of the film.
    const wide = $<HTMLVideoElement>(".zx-studio__wide video");
    const tall = $<HTMLVideoElement>(".zx-studio__tall video");
    let portrait = false;
    let matching = false;
    const match = () => {
      if (!portrait || matching || "portrait" in frame.dataset || tall.paused || tall.readyState < 3) return;
      matching = true;
      tall.addEventListener(
        "seeked",
        () => {
          matching = false;
          if (portrait) frame.dataset.portrait = "";
        },
        { once: true },
      );
      tall.currentTime = wide.currentTime + 0.04;
    };
    tall.addEventListener("playing", match);

    /** An H in fractions of its box: stems of width `a`, crossbar from c0 to c1. */
    const aitchShape = (a: number, c0: number, c1: number): [number, number][] => [
      [0, 0], [a, 0], [a, c0], [1 - a, c0], [1 - a, 0], [1, 0],
      [1, 1], [1 - a, 1], [1 - a, c1], [a, c1], [a, 1], [0, 1],
    ];

    const draw = (t: number) => {
      if (!box) box = measure();
      if (!box) return;
      const { base, glyph, wide: big, stem, bar, tw, ew } = box;
      progress.current = t;

      // 1. T and E fold into the H and fade.
      const r = easeInOutCubic(span01(t, T.retract));
      tee.style.transform = r ? `translate3d(${r * tw * 0.35}px, 0, 0) scale(${1 - r * 0.35})` : "";
      ee.style.transform = r ? `translate3d(${-r * ew * 0.35}px, 0, 0) scale(${1 - r * 0.35})` : "";
      tee.style.opacity = ee.style.opacity = r ? String(1 - r) : "";

      // 2. The H stretches; 3. it opens into the frame; 4. the frame narrows to portrait.
      const st = easeInOutCubic(span01(t, T.stretch));
      const op = easeInOutCubic(span01(t, T.open));
      const cl = easeInOutCubic(span01(t, T.close));
      const shrink = easeInOutCubic(clamp01((t - T.narrow) / (T.land - T.narrow)));
      const held = lerpRect(glyph, big, st);
      const rect = shrink > 0 ? lerpRect(base, $slot(), shrink) : lerpRect(held, base, op);
      const taken = t >= T.take;
      frame.style.visibility = taken ? "" : "hidden";
      aitch.style.visibility = taken ? "hidden" : "";
      if (cl < 1) {
        const sw = lerp(stem, stem * 1.5, st);
        const a = sw / held.w;
        const c0 = lerp(lerp(bar[0], bar[0] * 0.88, st), 0, cl);
        const c1 = lerp(lerp(bar[1], 1 - (1 - bar[1]) * 0.88, st), 1, cl);
        placeShape(frame, base, rect, aitchShape(a, c0, c1));
      } else {
        // Square corners at the moment the notches close, rounding as it grows.
        const round = easeInOutCubic(clamp01((t - T.close[1]) / (T.open[1] - T.close[1])));
        placeRect(frame, base, rect, box.big * round);
      }
      ink.style.opacity = String(1 - span01(t, T.ink));

      // BEYOND and FRAMES keep clear of the growing frame, then fall away and fade.
      const edge = shrink > 0 ? base : rect;
      words[0].style.transform = `translate3d(${Math.min(0, edge.x - glyph.x)}px, 0, 0)`;
      words[1].style.transform = `translate3d(${Math.max(0, edge.x + edge.w - glyph.x - glyph.w)}px, 0, 0)`;
      [left, right].forEach((side) =>
        side.forEach((c, i) => {
          const fall = clamp01((op - 0.08 - i * 0.06) / 0.4);
          c.style.transform = fall ? `translate3d(0, ${420 * fall * fall}%, 0)` : "";
          c.style.opacity = fall ? String(1 - fall) : "";
        }),
      );

      // The portrait reel waits under the frame once it starts to narrow.
      frame.toggleAttribute("data-near", t > T.narrow - 0.04);
      portrait = t >= T.swap;
      if (portrait) match();
      else delete frame.dataset.portrait;
      trail.current?.scatter(clamp01(t / T.open[1]), glyph.x + glyph.w / 2, glyph.y + glyph.h / 2);
    };
    let slot: Rect | null = null;
    const $slot = () => (slot ??= rectOf($(".zx-hero__slot"), root));

    const state = { t: 0 };
    tl.fromTo(state, { t: 0 }, { t: 1, duration: 1, onUpdate: () => draw(state.t) }, 0);

    const remeasure = () => {
      box = null;
      slot = null;
      draw(state.t);
    };
    const observer = new ResizeObserver(remeasure);
    observer.observe(root);
    document.fonts.ready.then(() => frame.isConnected && remeasure());
    draw(0);
    return () => {
      observer.disconnect();
      tall.removeEventListener("playing", match);
      portrait = false;
      delete frame.dataset.portrait;
      delete frame.dataset.near;
      progress.current = 0;
      trail.current?.scatter(0, 0, 0);
      [...moved, ink].forEach((el) => {
        el.style.transform = el.style.clipPath = el.style.opacity = el.style.visibility = "";
      });
    };
  }, []);

  return (
    <>
      <Scene length={2.8} build={build} label="Introduction" className="zx-hero-stage">
        <div ref={stage} className="zx-hero">
          <ObjectTrail surface={stage} ref={trail} enabled={() => !transition.held && progress.current < 0.005} />
          <h1 className="zx-hero__title">
            <span className="sr-only">Beyond the frames</span>
            <span aria-hidden className="zx-word">{letters("BEYOND")}</span>
            <span aria-hidden className="zx-word zx-the">
              {letters("T")}
              <span className="zx-ch-mask">
                <span className="zx-letter">
                  H<span className="zx-hero__baseline" />
                </span>
              </span>
              {letters("E")}
            </span>
            <span aria-hidden className="zx-word">{letters("FRAMES")}</span>
          </h1>
          <div ref={studio} className="zx-studio">
            <p className="zx-hero__intro">ZORX Media makes video, photography, drone and social media content <strong>for people with something to show.</strong></p>
            <span aria-hidden className="zx-studio__line is-left" />
            <button type="button" className="zx-hero__frame" data-cursor="play" aria-label="Play the ZORX Media showreel" onClick={(e) => openFilm(showreel, e.currentTarget, e.currentTarget.querySelector<HTMLElement>(".zx-studio__panel"))}>
              <Media folder="site/showreel" motion="visible" sizes="92vw" className="size-full zx-studio__wide" />
              <Media folder="site/showreel-portrait" motion="visible" sizes="(min-width: 640px) 30vw, 60vw" className="zx-studio__tall" />
              <span aria-hidden className="zx-studio__panel" />
              <span aria-hidden className="zx-play" />
              <span aria-hidden className="zx-hero__ink" />
            </button>
            <DragStickers canvas={studio} />
            <span aria-hidden className="zx-studio__line is-right" />
            <p className="zx-hero__note">Planned with care. Shot with nerve.</p>
          </div>
          <p className="zx-scrollcue" aria-hidden>Scroll ↓</p>
          {hint && <p className="zx-hint" aria-hidden>Tap to stick</p>}
        </div>
      </Scene>
    </>
  );
}

