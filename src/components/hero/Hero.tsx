"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DragStickers } from "./DragStickers";
import { ObjectTrail, type TrailHandle } from "@/components/motion/ObjectTrail";
import { Scene } from "@/components/motion/Scene";
import { Media } from "@/components/media/Media";
import { Logo } from "@/components/site/Logo";
import { reel, stickers as objects } from "@/lib/content/site";
import { gsap } from "@/lib/motion/gsap";
import { clamp01, easeInOutCubic, lerp, lerpRect, placeRect, rectOf, type Rect } from "@/lib/motion/rect";
import { scroll } from "@/lib/motion/scroll";
import { ease } from "@/lib/motion/tokens";
import { useMotion } from "@/lib/motion/useMotion";
import { transition } from "@/lib/transition/engine";
import { useFilm } from "@/providers/MediaProvider";

const SEEN = "zx:intro";
const letters = (word: string) =>
  [...word].map((c, i) => (
    <span key={i} className="zx-ch-mask">
      <span className="zx-letter">{c}</span>
    </span>
  ));

/** Desktop, once per session. Progress is real; `min` only gives the intro time to read. */
const MIN = 2200;
const MAX = 4500;

/** Lines, caption and stickers arrive. `unit` is the length of one beat. */
function settle(tl: gsap.core.Timeline, root: HTMLElement, at: number, unit: number) {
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
  const counter = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const wantsIntro = useRef<boolean | undefined>(undefined);
  const stop = useRef<() => void>(undefined);
  const openFilm = useFilm();
  const [hint, setHint] = useState(true);

  const intro = useCallback(() => {
    const root = stage.current;
    const count = counter.current;
    if (!root || !count || busy.current) return;
    busy.current = true;
    const doc = document.documentElement;
    const chars = [...root.querySelectorAll<HTMLElement>(".zx-letter")];
    const frame = root.querySelector<HTMLElement>(".zx-hero__frame")!;
    const unlock = scroll.lock();
    const digits = [...count.querySelectorAll<HTMLElement>("[data-digit]")];
    const mark2 = count.querySelector<HTMLElement>(".zx-intro__logo")!;
    const fill = count.querySelector<HTMLElement>(".zx-intro__fill")!;

    // Real progress: each asset that has decoded, plus fonts.
    let done = 0;
    const total = objects.length + 1;
    const mark = () => void (done += 1);
    objects.forEach((o) => {
      const img = new Image();
      img.src = o.src;
      img.decode().then(mark, mark);
    });
    document.fonts.ready.then(mark);

    gsap.set(chars, { yPercent: 140 });
    gsap.set(frame, { autoAlpha: 0 });
    delete doc.dataset.intro;

    const began = performance.now();
    let value = 0;
    let shown = false;
    let stamped = 0;

    const finish = () => {
      gsap.ticker.remove(step);
      const tl = gsap.timeline({ onComplete: end });
      tl.to(mark2, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.55, ease: "power3.inOut" }, 0);
      if (shown) tl.to(digits, { yPercent: -120, duration: 0.5, ease: "power3.in", stagger: 0.07 }, 0);
      const t = shown ? 0.32 : 0;
      tl.to(chars, { yPercent: 0, duration: 0.9, ease: ease.out, stagger: 0.05 }, t);
      tl.to(frame, { autoAlpha: 1, duration: 0.6 }, t + 0.28);
      running = tl;
    };
    let running: gsap.core.Timeline | undefined;
    const end = () => {
      gsap.set([...chars, ...digits, mark2, fill], { clearProps: "all" });
      gsap.set(frame, { clearProps: "opacity,visibility" });
      count.hidden = true;
      unlock();
      busy.current = false;
      stop.current = undefined;
    };
    const step = (_t: number, delta: number) => {
      const ms = performance.now() - began;
      const goal = ms > MAX ? 100 : Math.min(done / total, ms / MIN) * 100;
      if (!shown) {
        shown = true;
        count.hidden = false;
      }
      value += (goal - value) * Math.min(1, (Math.min(delta, 50) / 1000) * (goal >= 100 ? 9 : 5));
      if (goal >= 100 && value > 99) value = 100;
      const text = String(Math.floor(value)).padStart(1, "0");
      digits.forEach((d, i) => (d.textContent = text[i] ?? ""));
      fill.style.clipPath = `inset(${100 - value}% 0 0 0)`;
      // Objects land along a curve as the count climbs.
      const due = Math.floor(value / 10);
      while (stamped < due) {
        const p = stamped / 9;
        trail.current?.stamp(root.clientWidth * lerp(0.22, 0.78, p), root.clientHeight * (0.36 + Math.sin(p * Math.PI * 2.4) * 0.12));
        stamped += 1;
      }
      if (value >= 100) finish();
    };
    gsap.ticker.add(step);
    stop.current = () => {
      gsap.ticker.remove(step);
      running?.kill();
      end();
    };
  }, []);

  useEffect(() => {
    const doc = document.documentElement;
    // Kept in a ref because development mode mounts twice.
    wantsIntro.current ??= doc.dataset.intro === "pending";
    const first = wantsIntro.current;
    if (first) {
      try {
        sessionStorage.setItem(SEEN, "1");
      } catch {}
      intro();
    }
    // Without the preloader, open with a few objects already in play.
    const timers: number[] = [];
    if (!first) {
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
      timers.push(window.setTimeout(off, 5000));
    }
    return () => {
      timers.forEach(clearTimeout);
      delete doc.dataset.intro;
      stop.current?.();
    };
  }, [intro]);

  // Arriving from another page: the headline rolls in as the card slides.
  useMotion((root, { entered }) => {
    if (!transition.busy || transition.incomingY > 0) return;
    const roll = gsap.from(root.querySelectorAll(".zx-letter"), { yPercent: 140, duration: 1, ease: ease.out, stagger: 0.05, paused: true, clearProps: "transform" });
    entered(() => roll.play());
  }, stage);

  // Phones and small tablets have no pinned scene, so the section arrives on its own.
  useMotion((root) => {
    const mm = gsap.matchMedia();
    mm.add("(max-width: 899px)", () => {
      gsap.from(root.querySelector(".zx-hero__intro"), { autoAlpha: 0, y: 30, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: root, start: "top 80%" } });
      settle(gsap.timeline({ scrollTrigger: { trigger: root.querySelector(".zx-hero__frame"), start: "top 55%" } }), root, 0, 0.6);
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
    const draw = (t: number) => {
      if (!box) measure();
      const { base, tile, slot, big, small } = box!;
      progress.current = t;
      const grow = easeInOutCubic(clamp01(t / 0.4));
      const shrink = easeInOutCubic(clamp01((t - 0.52) / 0.38));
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
      trail.current?.scatter(clamp01(t / 0.42), tile.x + tile.w / 2, tile.y + tile.h / 2);
    };

    const state = { t: 0 };
    tl.fromTo(state, { t: 0 }, { t: 1, duration: 1, onUpdate: () => draw(state.t) }, 0)
      .fromTo($(".zx-hero__intro"), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.16, ease: "power3.out" }, 0.7);
    // Once the frame has all but landed, one line is drawn through it, left to right.
    settle(tl, root, 0.83, 0.1);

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
      <Scene length={2.3} build={build} label="Introduction" className="zx-hero-stage">
        <div ref={stage} className="zx-hero">
          <ObjectTrail surface={stage} ref={trail} enabled={() => !busy.current && progress.current < 0.005} />
          <h1 className="zx-hero__title">
            <span className="sr-only">Bold frames</span>
            <span aria-hidden className="zx-word">{letters("BOLD")}</span>
            <span aria-hidden className="zx-hero__tile" />
            <span aria-hidden className="zx-word">{letters("FRAMES")}</span>
          </h1>
          <div ref={counter} className="zx-count" aria-hidden hidden>
            <span className="zx-count__n">
              <span data-digit>0</span>
              <span data-digit />
              <span data-digit />
            </span>
            <span className="zx-intro__logo">
              <Logo alt="" eager className="opacity-15" />
              <span className="zx-intro__fill">
                <Logo alt="" eager />
              </span>
            </span>
          </div>
          <div ref={studio} className="zx-studio">
            <p className="zx-hero__intro">ZORX Media makes video, photography, drone and social media content <strong>for people with something to show.</strong></p>
            <span aria-hidden className="zx-studio__line is-left" />
            <button type="button" className="zx-hero__frame" data-cursor="play" aria-label="Play the sample reel" onClick={(e) => openFilm(reel, e.currentTarget)}>
              <Media folder="site/reel" motion="visible" eager sizes="92vw" className="size-full" />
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

