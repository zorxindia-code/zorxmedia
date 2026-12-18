"use client";

import { useCallback } from "react";
import { Media } from "@/components/media/Media";
import { Scene } from "@/components/motion/Scene";
import type { Service } from "@/lib/content/site";
import type { Pic } from "@/lib/cms/view";
import type { gsap } from "@/lib/motion/gsap";

/** `gallery`: pictures chosen in the Content Studio, used in order in place of the built-in ones. */
export function WhatWeDo({ service, gallery = [] }: { service: Service; gallery?: Pic[] }) {
  const build = useCallback((tl: gsap.core.Timeline, stage: HTMLElement) => {
    const items = [...stage.querySelectorAll<HTMLElement>(".zx-do__item")];
    const pics = [...stage.querySelectorAll<HTMLElement>(".zx-do__pics > *")];
    const bar = stage.querySelector<HTMLElement>(".zx-do__bar")!;
    let at = -1;
    const state = { t: 0 };
    const draw = () => {
      bar.style.transform = `scaleY(${state.t})`;
      const next = Math.min(items.length - 1, Math.floor(state.t * items.length));
      if (next === at) return;
      at = next;
      items.forEach((el, i) => el.toggleAttribute("data-on", i === at));
      pics.forEach((el, i) => el.toggleAttribute("data-on", i <= at));
    };
    tl.fromTo(state, { t: 0 }, { t: 1, duration: 1, onUpdate: draw }, 0);
    draw();
  }, []);
  return (
    <Scene length={service.does.length * 0.5} build={build} label="What we do" className="zx-do zx-wrap">
      <div className="zx-do__list">
        <h2 className="zx-label">What we do</h2>
        <span className="zx-do__rail" aria-hidden>
          <span className="zx-do__bar" />
        </span>
        <ul>
          {service.does.map((d, i) => (
            <li key={d.name} className="zx-do__item">
              <Media folder={`services/${service.slug}`} n={i + 2} sizes="90vw" className="zx-do__inline" pic={gallery[i]} />
              <h3 className="zx-display">{d.name}</h3>
              <div>
                <p>{d.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="zx-do__pics" aria-hidden>
        {service.does.map((d, i) => (
          <Media key={d.name} folder={`services/${service.slug}`} n={i + 2} sizes="55vw" pic={gallery[i]} />
        ))}
      </div>
    </Scene>
  );
}
