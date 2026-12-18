"use client";

import type { KeyboardEvent, PointerEvent } from "react";

export const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
};

/**
 * Drag to reorder with a handle. Pointer events, so it works with a mouse, a finger or
 * a pen; arrow keys on the handle do the same for the keyboard. Items carry
 * data-sort-item; the dragged one follows the pointer and the drop place is marked.
 */
let active: { from: number; to: number; x: number; y: number; el: HTMLElement; centers: { x: number; y: number }[] } | null = null;

export function useSortable<T>(items: T[], onChange: (next: T[]) => void) {
  // The list is found from the handle, and one drag at a time is kept outside React,
  // so nothing here reads React state or refs while rendering.
  const els = (from: Element) => [...(from.closest("[data-sort-list]")?.querySelectorAll<HTMLElement>(":scope > [data-sort-item]") ?? [])];
  const indexOf = (target: HTMLElement) => els(target).findIndex((n) => n.contains(target));

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    const all = els(e.currentTarget);
    const index = indexOf(e.currentTarget);
    const el = all[index];
    if (!el) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    active = {
      from: index,
      to: index,
      x: e.clientX,
      y: e.clientY,
      el,
      centers: all.map((n) => {
        const r = n.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }),
    };
    el.dataset.dragging = "";
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const d = active;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.el.style.transform = `translate(${dx}px, ${dy}px)`;
    const here = d.centers[d.from]!;
    const px = here.x + dx;
    const py = here.y + dy;
    let best = d.from;
    let dist = Infinity;
    d.centers.forEach((c, i) => {
      const k = (c.x - px) ** 2 + (c.y - py) ** 2;
      if (k < dist) {
        dist = k;
        best = i;
      }
    });
    if (best !== d.to) {
      els(d.el).forEach((n, i) => n.toggleAttribute("data-drop", i === best && best !== d.from));
      d.to = best;
    }
  };

  const end = () => {
    const d = active;
    if (!d) return;
    active = null;
    d.el.style.transform = "";
    delete d.el.dataset.dragging;
    els(d.el).forEach((n) => n.removeAttribute("data-drop"));
    if (d.to !== d.from) onChange(move(items, d.from, d.to));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const index = indexOf(e.currentTarget);
    if (index < 0) return;
    const to = e.key === "ArrowUp" || e.key === "ArrowLeft" ? index - 1 : e.key === "ArrowDown" || e.key === "ArrowRight" ? index + 1 : -1;
    if (to < 0 || to >= items.length || to === index) return;
    e.preventDefault();
    const list = els(e.currentTarget);
    onChange(move(items, index, to));
    requestAnimationFrame(() => list[0]?.parentElement && els(list[0])[to]?.querySelector<HTMLElement>("[data-sort-handle]")?.focus());
  };

  return {
    list: { "data-sort-list": "" },
    handle: {
      "data-sort-handle": "",
      onPointerDown,
      onPointerMove,
      onPointerUp: end,
      onPointerCancel: end,
      onKeyDown,
      "aria-label": "Drag to reorder, or use the arrow keys",
      title: "Drag to reorder",
    },
  };
}
