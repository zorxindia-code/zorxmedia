"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DragStickers } from "./DragStickers";
import { ObjectTrail, type TrailHandle } from "@/components/motion/ObjectTrail";
import { Scene } from "@/components/motion/Scene";
import { Media } from "@/components/media/Media";
import { showreel } from "@/lib/content/site";
import type { ShowreelView } from "@/lib/cms/view";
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
 * T and E retract while the H of THE widens, in place on the headline, into a small
 * showreel between BEYOND and FRAMES; that inline reel then grows into the landscape
 * frame, narrows onto its portrait panel, lands, and only then does anything around
 * it appear. Every value is a function of scroll position, so reversing retraces it exactly.
 */
const T = {
  retract: [0, 0.05],
  morph: [0, 0.08], // H to the inline reel, at the headline's height
  grow: [0.08, 0.36], // inline reel to the full landscape frame
  narrow: 0.42,
  land: 0.72,
  swap: 0.74,
  reveal: 0.76,
  done: 0.95,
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

/** `reel`: showreel media published in the Content Studio. Only the files change; every animation stays the same. */
export function Hero({ reel }: { reel?: ShowreelView | null }) {
  const film = reel?.film ? { src: reel.film.src, poster: reel.film.poster?.src ?? "", title: "ZORX Media showreel", ratio: reel.film.width / reel.film.height } : showreel;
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
    type Box = { base: Rect; glyph: Rect; tile: Rect; stem: number; bar: [number, number]; big: number; small: number; gap: number; room: [number, number]; tw: number; ew: number; chars: [Rect[], Rect[]] };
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
      const t0 = rectOf(tee, root);
      const e0 = rectOf(ee, root);
      const before = rectOf(words[0], root);
      const after = rectOf(words[1], root);
      // The inline reel takes the place of THE, as tall as the capitals beside it.
      const tile = { x: t0.x, y: glyph.y, w: e0.x + e0.w - t0.x, h: glyph.h };
      return {
        base: rectOf(frame, root),
        glyph,
        tile,
        stem: shape.stem * fs,
        bar: [(shape.barTop - shape.top) / -shape.top, (shape.barBottom - shape.top) / -shape.top],
        big: parseFloat(getComputedStyle(frame).borderTopLeftRadius),
        small: Math.min(glyph.h * 0.14, parseFloat(getComputedStyle(frame).borderTopLeftRadius)),
        gap: parseFloat(cs.columnGap) || fs * 0.22,
        // How far each word may drift outwards and still stay on screen.
        room: [before.x * 0.6, (root.clientWidth - after.x - after.w) * 0.6],
        tw: t0.w,
        ew: e0.w,
        chars: [left.map((c) => rectOf(c, root)), right.map((c) => rectOf(c, root))],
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
      const { base, glyph, tile, stem, bar, big, small, gap, room, tw, ew, chars } = box;
      progress.current = t;

      // T and E fold into the H and fade.
      const r = easeInOutCubic(span01(t, T.retract));
      tee.style.transform = r ? `translate3d(${r * tw * 0.35}px, 0, 0) scale(${1 - r * 0.35})` : "";
      ee.style.transform = r ? `translate3d(${-r * ew * 0.35}px, 0, 0) scale(${1 - r * 0.35})` : "";
      tee.style.opacity = ee.style.opacity = r ? String(1 - r) : "";

      // The H widens sideways, at the height of the headline, and is the reel from its
      // first pixel: the video shows through, the stems part and the crossbar opens up
      // until it is the small showreel where THE stood. Then the original expansion
      // takes that inline reel to the landscape frame.
      const u = easeInOutCubic(span01(t, T.morph));
      const grow = easeInOutCubic(span01(t, T.grow));
      const shrink = easeInOutCubic(clamp01((t - T.narrow) / (T.land - T.narrow)));
      const w = lerp(glyph.w, tile.w, u);
      const inline = { x: lerp(glyph.x + glyph.w / 2, tile.x + tile.w / 2, u) - w / 2, y: tile.y, w, h: tile.h };
      const rect = shrink > 0 ? lerpRect(base, $slot(), shrink) : grow > 0 ? lerpRect(tile, base, grow) : inline;
      const taken = t > 0;
      frame.style.visibility = taken ? "" : "hidden";
      aitch.style.visibility = taken ? "hidden" : "";
      const open = clamp01(u / 0.7);
      if (open < 1) placeShape(frame, base, rect, aitchShape(stem / w, lerp(bar[0], 0, open), lerp(bar[1], 1, open)));
      else placeRect(frame, base, rect, grow > 0 ? lerp(small, big, grow) : small * clamp01((u - 0.7) / 0.3));
      ink.style.opacity = String(1 - clamp01(span01(t, T.morph) / 0.35));

      // BEYOND and FRAMES give way to the growing reel: each word drifts outwards, never
      // off screen, and each letter drops out of sight just before the frame's edge reaches it.
      const drift: [number, number] = [-grow * room[0], grow * room[1]];
      words[0].style.transform = grow ? `translate3d(${drift[0]}px, 0, 0)` : "";
      words[1].style.transform = grow ? `translate3d(${drift[1]}px, 0, 0)` : "";
      const late = clamp01((grow - 0.75) / 0.25);
      [left, right].forEach((side, k) =>
        side.forEach((c, i) => {
          const at = chars[k]![i]!;
          const near = k === 0 ? rect.x - (at.x + at.w + drift[0]) : at.x + drift[1] - (rect.x + rect.w);
          const fall = grow > 0 ? Math.max(late, clamp01(1 - near / gap)) : 0;
          c.style.transform = fall ? `translate3d(0, ${fall * 110}%, 0)` : "";
          c.style.opacity = fall ? String(1 - fall) : "";
        }),
      );

      // The portrait reel waits under the frame once it starts to narrow.
      frame.toggleAttribute("data-near", t > T.narrow - 0.04);
      portrait = t >= T.swap;
      if (portrait) match();
      else delete frame.dataset.portrait;
      trail.current?.scatter(clamp01(t / T.grow[1]), tile.x + tile.w / 2, tile.y + tile.h / 2);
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
      <Scene length={2.6} build={build} label="Introduction" className="zx-hero-stage">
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
            <button type="button" className="zx-hero__frame" data-cursor="play" aria-label="Play the ZORX Media showreel" onClick={(e) => openFilm(film, e.currentTarget, e.currentTarget.querySelector<HTMLElement>(".zx-studio__panel"))}>
              <Media folder="site/showreel" motion="visible" sizes="92vw" className="size-full zx-studio__wide" clip={reel?.wide} />
              <Media folder="site/showreel-portrait" motion="visible" sizes="(min-width: 640px) 30vw, 60vw" className="zx-studio__tall" clip={reel?.tall} />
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

