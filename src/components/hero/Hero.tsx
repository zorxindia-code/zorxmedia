"use client";

import Image, { getImageProps } from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { DragStickers } from "./DragStickers";
import { ObjectTrail, type TrailHandle } from "@/components/motion/ObjectTrail";
import { Scene } from "@/components/motion/Scene";
import { Media } from "@/components/media/Media";
import { showreel, still } from "@/lib/content/site";
import { gsap } from "@/lib/motion/gsap";
import { clamp01, easeInOutCubic, lerp, lerpRect, placeRect, rectOf, type Rect } from "@/lib/motion/rect";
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

const opening = { src: still("site/showreel"), alt: "", fill: true, sizes: "92vw" };
const { srcSet } = getImageProps(opening).props;

/**
 * One scroll timeline for the whole stage, in fractions of the scene:
 * the frame grows to the landscape reel, narrows onto its portrait panel,
 * lands, and only then does anything around it appear.
 */
const T = { grow: 0.36, narrow: 0.44, land: 0.76, swap: 0.78, reveal: 0.8, done: 0.97 };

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
    const words = [...root.querySelectorAll<HTMLElement>(".zx-word")] as [HTMLElement, HTMLElement];
    const left = [...words[0].querySelectorAll<HTMLElement>(".zx-ch-mask")].reverse();
    const right = [...words[1].querySelectorAll<HTMLElement>(".zx-ch-mask")];
    let box: { base: Rect; tile: Rect; slot: Rect; big: number; small: number } | null = null;

    // All positions come from real layout, so any size or zoom level works.
    const measure = () => {
      words.forEach((w) => (w.style.transform = ""));
      frame.style.transform = frame.style.clipPath = "";
      box = {
        base: rectOf(frame, root),
        tile: rectOf($(".zx-hero__tile"), root),
        slot: rectOf($(".zx-hero__slot"), root),
        big: parseFloat(getComputedStyle(frame).borderTopLeftRadius),
        small: parseFloat(getComputedStyle($(".zx-hero__tile")).borderTopLeftRadius),
      };
    };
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

    const draw = (t: number) => {
      if (!box) measure();
      const { base, tile, slot, big, small } = box!;
      progress.current = t;
      const grow = easeInOutCubic(clamp01(t / T.grow));
      const shrink = easeInOutCubic(clamp01((t - T.narrow) / (T.land - T.narrow)));
      const r = shrink > 0 ? lerpRect(base, slot, shrink) : lerpRect(tile, base, grow);
      placeRect(frame, base, r, lerp(small, big, grow));
      words[0].style.transform = `translate3d(${lerp(tile.x, base.x, grow) - tile.x}px, 0, 0)`;
      words[1].style.transform = `translate3d(${lerp(tile.x + tile.w, base.x + base.w, grow) - tile.x - tile.w}px, 0, 0)`;
      [left, right].forEach((side) =>
        side.forEach((c, i) => {
          const fall = clamp01((grow - 0.08 - i * 0.06) / 0.4);
          c.style.transform = fall ? `translate3d(0, ${420 * fall * fall}%, 0)` : "";
        }),
      );
      // The line is drawn once the frame has all but landed, and leaves before it grows.
      frame.toggleAttribute("data-near", t > T.narrow - 0.04);
      portrait = t >= T.swap;
      if (portrait) match();
      else delete frame.dataset.portrait;
      trail.current?.scatter(clamp01(t / 0.42), tile.x + tile.w / 2, tile.y + tile.h / 2);
    };

    const state = { t: 0 };
    tl.fromTo(state, { t: 0 }, { t: 1, duration: 1, onUpdate: () => draw(state.t) }, 0);

    const remeasure = () => {
      box = null;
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
      [frame, ...words, ...left, ...right].forEach((el) => {
        el.style.transform = "";
        el.style.clipPath = "";
      });
    };
  }, []);

  return (
    <>
      <link rel="preload" as="image" imageSrcSet={srcSet} imageSizes={opening.sizes} media="(min-width: 900px)" fetchPriority="high" />
      <Scene length={2.3} build={build} label="Introduction" className="zx-hero-stage">
        <div ref={stage} className="zx-hero">
          <ObjectTrail surface={stage} ref={trail} enabled={() => !transition.held && progress.current < 0.005} />
          <h1 className="zx-hero__title">
            <span className="sr-only">Bold frames</span>
            <span aria-hidden className="zx-word">{letters("BOLD")}</span>
            <span aria-hidden className="zx-hero__tile">
              <Image {...opening} alt="" decoding="sync" />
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

