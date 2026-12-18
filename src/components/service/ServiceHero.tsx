"use client";

import Image from "next/image";
import { useCallback } from "react";
import { CmsImage } from "@/components/media/CmsImage";
import { Media } from "@/components/media/Media";
import type { Shown } from "@/lib/cms/view";
import { Scene } from "@/components/motion/Scene";
import { still, type Service } from "@/lib/content/site";
import type { gsap } from "@/lib/motion/gsap";
import { clamp01, easeInOutCubic, lerp, lerpRect, placeRect, rectOf, type Rect } from "@/lib/motion/rect";

/** The gap in the headline holds a picture that grows to fill the screen. */
/** `cover`: the picture or video chosen in the Content Studio; the built-in one otherwise. */
export function ServiceHero({ service, cover }: { service: Service; cover?: Shown | null }) {
  const pic = cover?.kind === "image" ? cover.pic : cover?.kind === "video" ? cover.clip.poster : null;
  const build = useCallback((tl: gsap.core.Timeline, stage: HTMLElement) => {
    const frame = stage.querySelector<HTMLElement>(".zx-shero__frame")!;
    const gap = stage.querySelector<HTMLElement>(".zx-shero__gap")!;
    const lines = [...stage.querySelectorAll<HTMLElement>(".zx-shero__line")];
    const sides = [...stage.querySelectorAll<HTMLElement>("[data-side]")];
    let box: { base: Rect; gap: Rect; radius: number } | null = null;
    const draw = (t: number) => {
      if (!box) {
        frame.style.transform = frame.style.clipPath = "";
        [...lines, ...sides].forEach((l) => (l.style.transform = ""));
        box = { base: rectOf(frame, stage), gap: rectOf(gap, stage), radius: parseFloat(getComputedStyle(frame).borderTopLeftRadius) };
      }
      const g = easeInOutCubic(clamp01(t / 0.75));
      placeRect(frame, box.base, lerpRect(box.gap, box.base, g), lerp(12, box.radius, g));
      const h = window.innerHeight;
      lines[0]!.style.transform = `translate3d(0, ${-g * h * 0.6}px, 0)`;
      lines[2]!.style.transform = `translate3d(0, ${g * h * 0.6}px, 0)`;
      sides.forEach((s) => (s.style.transform = `translate3d(${Number(s.dataset.side) * g * window.innerWidth * 0.8}px, 0, 0)`));
    };
    const state = { t: 0 };
    tl.fromTo(state, { t: 0 }, { t: 1, duration: 1, onUpdate: () => draw(state.t) }, 0);
    const again = () => {
      box = null;
      draw(state.t);
    };
    const observer = new ResizeObserver(again);
    observer.observe(stage);
    document.fonts.ready.then(() => frame.isConnected && again());
    draw(0);
    return () => {
      observer.disconnect();
      [frame, ...lines, ...sides].forEach((el) => el.removeAttribute("style"));
    };
  }, []);
  const [left, right] = service.title[1].split("[]") as [string, string];
  return (
    <Scene length={1.4} build={build} label={service.name} className="zx-shero">
      <p className="zx-label zx-shero__label">{service.name}</p>
      <h1 className="zx-shero__title">
        <span className="sr-only">
          {service.name}: {service.title.join(" ").replace("[] ", "").replace("[]", "")}
        </span>
        <span aria-hidden className="zx-shero__line">
          {service.title[0]}
        </span>
        <span aria-hidden className="zx-shero__line is-mid">
          <span data-side="-1">{left.trim()}</span>
          <span className="zx-shero__gap">
            {pic ? <CmsImage pic={pic} sizes="92vw" eager alt="" /> : <Image src={still(`services/${service.slug}`)} alt="" fill sizes="92vw" loading="eager" decoding="sync" />}
          </span>
          {right.trim() && <span data-side="1">{right.trim()}</span>}
        </span>
        <span aria-hidden className="zx-shero__line">
          {service.title[2]}
        </span>
      </h1>
      <Media folder={`services/${service.slug}`} motion="visible" eager sizes="92vw" className="zx-shero__frame" pic={pic} clip={cover?.kind === "video" ? cover.clip : null} />
    </Scene>
  );
}
