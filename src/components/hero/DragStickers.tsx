"use client";

import { useEffect, useRef, type RefObject } from "react";
import Image from "next/image";
import { stickers, type StickerName } from "@/lib/content/site";
import { isReduced } from "@/lib/motion/env";
import { gsap } from "@/lib/motion/gsap";

const pins: { name: StickerName; label?: string }[] = [{ name: "drone" }, { name: "camera", label: "Drag me" }];
const clamp = gsap.utils.clamp(-16, 16);

let registered = false;

/**
 * Two stickers resting on the showreel. They fill the frame's grid cell but sit
 * outside its clipping, and can be dropped anywhere inside `canvas`.
 * Each wrapper owns one movement: pin = position, turn = entrance and swing,
 * lift = hover and hold, float = idle drift.
 */
export function DragStickers({ canvas }: { canvas: RefObject<HTMLElement | null> }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = root.current;
    const bounds = canvas.current;
    if (!host || !bounds) return;
    let gone = false;
    let undo = () => {};
    void Promise.all([import("gsap/Draggable"), import("gsap/InertiaPlugin")]).then(([{ Draggable }, { InertiaPlugin }]) => {
      if (gone) return;
      // Draggable adds a document listener each time it is registered, so only once per visit.
      if (!registered) gsap.registerPlugin(Draggable, InertiaPlugin);
      registered = true;
      const drags = [...host.querySelectorAll<HTMLElement>(".zx-pin")].flatMap((pin) => {
        const turn = pin.querySelector(".zx-pin__turn")!;
        const swing = (rotation: number, duration: number, ease = "power2.out") => gsap.to(turn, { rotation, duration, ease, overwrite: "auto" });
        return Draggable.create(pin, {
          type: "x,y",
          bounds,
          inertia: !isReduced(),
          edgeResistance: 0.8,
          throwResistance: 2600,
          maxDuration: 0.9,
          cursor: "grab",
          activeCursor: "grabbing",
          onPress: () => pin.classList.add("is-held"),
          onDrag() {
            if (!isReduced()) swing(clamp(this.deltaX * 1.3), 0.3);
          },
          onRelease() {
            pin.classList.remove("is-held");
            // Comes to rest slightly off its last angle, as if put down by hand.
            if (!isReduced()) swing(clamp(this.deltaX * 0.8) + gsap.utils.random(-5, 5), 0.9, "back.out(1.8)");
          },
        });
      });
      const observer = new ResizeObserver(() => drags.forEach((d) => !d.isPressed && d.applyBounds(bounds)));
      observer.observe(bounds);
      undo = () => {
        observer.disconnect();
        drags.forEach((d) => d.kill());
      };
    });
    return () => {
      gone = true;
      undo();
    };
  }, [canvas]);

  return (
    <div ref={root} className="zx-hero__slot" aria-hidden>
      {pins.map(({ name, label }) => {
        const art = stickers.find((s) => s.name === name)!;
        return (
          <div key={name} className="zx-pin" data-pin={name}>
            <div className="zx-pin__turn">
              <div className="zx-pin__lift">
                <div className="zx-pin__float">
                  <Image src={art.src} alt="" width={art.w} height={art.h} sizes="(min-width: 640px) 14vw, 30vw" draggable={false} />
                  {label && <span className="zx-pin__label">{label}</span>}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
