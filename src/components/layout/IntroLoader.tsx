"use client";

import { useEffect, useRef } from "react";
import { Logo } from "@/components/site/Logo";
import { stickers } from "@/lib/content/site";
import { gsap } from "@/lib/motion/gsap";
import { scroll } from "@/lib/motion/scroll";
import { transition } from "@/lib/transition/engine";

/** Give up waiting and open anyway, so a lost request can never trap the visitor. */
const LIMIT = 4000;

/**
 * Full-screen intro, desktop home page, once per session. It is in the server HTML
 * and an inline script in the layout switches it on, so it is the first thing painted.
 *
 * html[data-intro] is the whole state:
 *   pending  covered, scripts not running yet    run     covered, counting
 *   reveal   cover lifting, page visible         (none)  finished, navigation shown
 * The page waits through transition.whenEntered / whenLanded, like after any page change.
 */
export function IntroLoader() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const doc = document.documentElement;
    const el = root.current;
    if (!el || !transition.held) return;
    doc.dataset.intro = "run";

    const $ = (s: string) => el.querySelector<HTMLElement>(s)!;
    const unlock = scroll.lock();
    const state = { v: 0 };
    let live = true;
    let exit: gsap.core.Timeline | undefined;

    const draw = () => {
      el.style.setProperty("--p", String(state.v));
      el.setAttribute("aria-valuenow", String(Math.round(state.v * 100)));
    };

    const leave = () => {
      // Only now, so reloading during the intro starts it again instead of cutting to the page.
      try {
        sessionStorage.setItem("zx:intro", "1");
      } catch {}
      doc.dataset.intro = "reveal";
      exit = gsap
        .timeline({ onComplete: finish })
        .to($(".zx-load__mark"), { y: -28, autoAlpha: 0, duration: 0.5, ease: "power1.in" }, 0)
        .to(el, { yPercent: -100, duration: 0.95, ease: "power4.inOut" }, 0.12)
        .add(() => transition.release("entered"), 0.55);
    };
    const finish = () => {
      delete doc.dataset.intro;
      gsap.set([el, $(".zx-load__mark")], { clearProps: "transform,opacity,visibility" });
      unlock();
      transition.release("landed");
      document.querySelectorAll("[data-chrome]").forEach((c, i) => c.animate([{ opacity: 0, translate: `0 ${i ? 12 : -12}px` }, { opacity: 1, translate: "0 0" }], { duration: 650, easing: "cubic-bezier(.22, 1, .36, 1)" }));
    };

    // Only what the first screen needs. Each one counts when it is ready, or has failed.
    const image = (src: string) => {
      const img = new Image();
      img.src = src;
      return img.decode();
    };
    const poster = document.querySelector<HTMLImageElement>(".zx-studio__wide img");
    const jobs = [document.fonts.ready, poster?.decode(), ...stickers.slice(0, 7).map((s) => image(s.src))];
    let done = 0;
    const to = (v: number) =>
      gsap.to(state, { v, duration: 0.5, ease: "power2.out", overwrite: true, onUpdate: draw, onComplete: () => void (v === 1 && live && leave()) });
    const advance = (n: number) => {
      if (!live || done >= jobs.length) return;
      done = n;
      to(done / jobs.length);
    };
    jobs.forEach((job) => Promise.resolve(job).catch(() => {}).then(() => advance(done + 1)));
    const limit = window.setTimeout(() => advance(jobs.length), LIMIT);

    return () => {
      live = false;
      clearTimeout(limit);
      gsap.killTweensOf(state);
      exit?.kill();
      unlock();
    };
  }, []);

  return (
    <div ref={root} className="zx-load" role="progressbar" aria-label="Loading ZORX Media" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
      <div className="zx-load__mark">
        <div className="zx-load__logo">
          <Logo alt="" eager />
          <Logo alt="" eager />
        </div>
        <div className="zx-load__line" />
      </div>
    </div>
  );
}
