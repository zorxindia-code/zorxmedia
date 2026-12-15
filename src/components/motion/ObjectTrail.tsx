"use client";

import { useEffect, useImperativeHandle, useRef, type Ref, type RefObject } from "react";
import { stickers as objects } from "@/lib/content/site";
import { isReduced, matches } from "@/lib/motion/env";
import { ease, media } from "@/lib/motion/tokens";

const MAX = 10;
const STEP = 0.035; // one object per 3.5% of stage width travelled

export type TrailHandle = {
  stamp: (x: number, y: number) => void;
  /** 0 = at rest, 1 = thrown clear of the stage, outward from (x, y). */
  scatter: (progress: number, x: number, y: number) => void;
  clear: () => void;
};

type Slot = { el: HTMLDivElement; x: number; y: number; rot: number; spin: number; live: boolean };

/**
 * Die-cut objects stamped along the pointer's path, or one per tap. Any of them
 * can be picked up and moved. Ten DOM nodes are created once and reused, and
 * nothing here goes through React state, so pointer movement never re-renders.
 */
export function ObjectTrail({ surface, ref, enabled }: { surface: RefObject<HTMLElement | null>; ref?: Ref<TrailHandle>; enabled?: () => boolean }) {
  const layer = useRef<HTMLDivElement>(null);
  const api = useRef<TrailHandle>(null);
  const allowed = useRef(enabled);
  useEffect(() => {
    allowed.current = enabled;
  });
  useImperativeHandle(ref, () => ({
    stamp: (x, y) => api.current?.stamp(x, y),
    scatter: (p, x, y) => api.current?.scatter(p, x, y),
    clear: () => api.current?.clear(),
  }));

  useEffect(() => {
    const host = surface.current;
    const root = layer.current;
    if (!host || !root) return;

    const slots: Slot[] = [];
    let made = 0;
    let travelled = 0;
    let last: [number, number] | null = null;
    let drag: { slot: Slot; dx: number; dy: number; moved: boolean; id: number } | null = null;
    let scattered = false;

    const put = (s: Slot, extra = "") => (s.el.style.transform = `translate(${s.x}px, ${s.y}px) translate(-50%, -50%) ${extra} rotate(${s.rot}deg)`);

    const stamp = (x: number, y: number) => {
      const art = objects[made % objects.length]!;
      let slot: Slot;
      if (slots.length < MAX) {
        const el = document.createElement("div");
        el.className = "zx-object";
        const img = new Image();
        img.alt = "";
        img.draggable = false;
        el.append(img);
        root.append(el);
        slot = { el, x, y, rot: 0, spin: 0, live: true };
        slots.push(slot);
      } else {
        slot = slots.shift()!;
        slots.push(slot);
        slot.el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      }
      const small = matches(media.light);
      const width = host.clientWidth * (small ? 0.38 : 0.17) * Math.sqrt(art.w / art.h);
      Object.assign(slot, { x, y, live: true, rot: Math.round((Math.random() - 0.5) * 36), spin: (made % 2 ? 1 : -1) * (120 + ((made * 137) % 180)) });
      made += 1;
      const img = slot.el.firstElementChild as HTMLImageElement;
      img.src = art.src;
      slot.el.style.width = `${width}px`;
      slot.el.style.aspectRatio = `${art.w} / ${art.h}`;
      slot.el.style.zIndex = String(made);
      put(slot);
      // Fade the oldest one early, so its slot is already clear when reused.
      const oldest = slots[0];
      if (slots.length === MAX && oldest && oldest !== slot) {
        oldest.live = false;
        oldest.el.firstElementChild!.animate([{}, { scale: 0.6, opacity: 0 }], { duration: 450, easing: ease.cssInOut, fill: "forwards" });
      }
      if (!isReduced())
        img.animate([{ scale: 0.2, opacity: 0, rotate: "-30deg" }, { scale: 1, opacity: 1, rotate: "0deg" }], { duration: 550, easing: ease.cssSnap });
    };

    const local = (e: PointerEvent): [number, number] => {
      const r = host.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const isControl = (e: Event) => (e.target as Element).closest?.("a, button, .zx-pin");

    const down = (e: PointerEvent) => {
      const el = (e.target as Element).closest?.(".zx-object");
      const slot = slots.find((s) => s.el === el);
      if (!slot || scattered) return;
      const [x, y] = local(e);
      drag = { slot, dx: slot.x - x, dy: slot.y - y, moved: false, id: e.pointerId };
      slot.el.style.zIndex = String(++made);
    };
    const move = (e: PointerEvent) => {
      const [x, y] = local(e);
      if (drag) {
        if (e.pointerId !== drag.id) return;
        if (!drag.moved && Math.hypot(drag.slot.x - x - drag.dx, drag.slot.y - y - drag.dy) < 6) return;
        if (!drag.moved) {
          drag.moved = true;
          drag.slot.el.setPointerCapture(e.pointerId);
          drag.slot.el.classList.add("is-held");
        }
        drag.slot.x = x + drag.dx;
        drag.slot.y = y + drag.dy;
        put(drag.slot, "scale(1.06)");
        return;
      }
      if (e.pointerType === "touch" || e.buttons || isReduced() || isControl(e) || allowed.current?.() === false) {
        last = null;
        return;
      }
      if (last) {
        travelled += Math.hypot(x - last[0], y - last[1]);
        if (travelled >= host.clientWidth * STEP) {
          travelled = 0;
          stamp(x, y);
        }
      }
      last = [x, y];
    };
    const up = (e: PointerEvent) => {
      if (drag && e.pointerId === drag.id) {
        const { slot, moved } = drag;
        drag = null;
        if (moved) {
          slot.el.classList.remove("is-held");
          put(slot);
          return;
        }
      }
      // pointerup is not sent when the touch became a scroll, so this is a real tap.
      if (e.type === "pointerup" && (e.pointerType === "touch" || isReduced()) && !isControl(e) && allowed.current?.() !== false) {
        stamp(...local(e));
        host.dispatchEvent(new CustomEvent("zx:stamp"));
      }
    };
    const leave = () => (last = null);

    api.current = {
      stamp,
      scatter(progress, ox, oy) {
        if (progress <= 0 && !scattered) return;
        scattered = progress > 0;
        const reach = Math.hypot(window.innerWidth, window.innerHeight);
        for (const s of slots) {
          let vx = s.x - ox;
          let vy = s.y - oy;
          const d = Math.hypot(vx, vy) || 1;
          vx /= d;
          vy /= d;
          const k = Math.min(1, Math.max(0, (progress - (d / reach) * 0.5) / 0.42)) ** 2;
          s.el.style.transform = `translate(${s.x + vx * reach * 1.2 * k}px, ${s.y + (vy * reach * 1.2 + reach * 0.18) * k}px) translate(-50%, -50%) rotate(${s.rot + s.spin * k}deg) scale(${1 - 0.15 * k})`;
        }
      },
      clear() {
        slots.splice(0).forEach((s) => s.el.remove());
      },
    };

    host.addEventListener("pointerdown", down);
    host.addEventListener("pointermove", move, { passive: true });
    host.addEventListener("pointerup", up);
    host.addEventListener("pointercancel", up);
    host.addEventListener("pointerleave", leave);
    return () => {
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerup", up);
      host.removeEventListener("pointercancel", up);
      host.removeEventListener("pointerleave", leave);
      api.current?.clear();
      api.current = null;
    };
  }, [surface]);

  return <div ref={layer} className="zx-trail" aria-hidden />;
}
