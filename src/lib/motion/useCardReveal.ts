"use client";

import type { RefObject } from "react";
import { transition } from "../transition/engine";
import { gsap, ScrollTrigger } from "./gsap";
import { openingTop, useMotion } from "./useMotion";

/**
 * Project cards open upwards from a mask while the cover eases back to size,
 * then the number and caption roll in. Cards in one row follow left to right.
 */
export function useCardReveal(scope: RefObject<HTMLElement | null>, dependencies: unknown[] = []) {
  useMotion(
    (root, { entered, landed }) => {
      root.querySelectorAll<HTMLElement>("[data-card]").forEach((card) => {
        const top = openingTop(card);
        const visible = top < window.innerHeight;
        if (visible && (!transition.busy || top + card.offsetHeight < 0)) return;
        const media = card.querySelector(".zx-card-media")!;
        const cover = media.firstElementChild!;
        const number = card.querySelector(".zx-pp__n");
        const radius = getComputedStyle(media).borderTopLeftRadius;
        const delay = ((card.getBoundingClientRect().left - root.getBoundingClientRect().left) / root.clientWidth) * 0.28;
        const tl = gsap.timeline({ paused: true, delay });
        tl.fromTo(media, { clipPath: `inset(100% 0% 0% 0% round ${radius})` }, { clipPath: `inset(0% 0% 0% 0% round ${radius})`, duration: 1.05, ease: "power4.inOut", clearProps: "clipPath" }, 0)
          .fromTo(cover, { scale: 1.14 }, { scale: 1, duration: 1.35, ease: "power3.out", clearProps: "transform" }, 0.15);
        if (number) tl.fromTo(number, { yPercent: 130 }, { yPercent: 0, duration: 0.9, ease: "expo.out", clearProps: "transform" }, 0.62);
        tl.fromTo(card.querySelectorAll(".zx-card-caption span, .zx-card-dir"), { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, ease: "power3.out", stagger: 0.07, clearProps: "all" }, 0.78);
        const play = () => tl.restart(true);
        if (visible) entered(play);
        else
          landed(() =>
            ScrollTrigger.create({
              trigger: card,
              start: "clamp(top 86%)",
              onEnter: (self) => {
                self.kill();
                play();
              },
            }),
          );
      });
    },
    scope,
    dependencies,
  );
}
