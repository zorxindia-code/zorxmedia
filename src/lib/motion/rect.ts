export type Rect = { x: number; y: number; w: number; h: number };

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  w: lerp(a.w, b.w, t),
  h: lerp(a.h, b.h, t),
});

/**
 * The box of `el`, in the coordinates of `origin` when given. Against an origin
 * the result is in layout pixels: a scaled ancestor, such as a page that is still
 * growing in after a transition, would otherwise shrink every distance and leave
 * a scene placed from stale, scaled measurements.
 */
export function rectOf(el: Element, origin?: HTMLElement): Rect {
  const r = el.getBoundingClientRect();
  if (!origin) return { x: r.left, y: r.top, w: r.width, h: r.height };
  const o = origin.getBoundingClientRect();
  const k = origin.offsetWidth ? o.width / origin.offsetWidth : 1;
  return { x: (r.left - o.left) / k, y: (r.top - o.top) / k, w: r.width / k, h: r.height / k };
}

/**
 * Make `el`, laid out at `base`, look as if it occupied `to`, cropping like
 * object-fit: cover. Uses only transform and clip-path, so it never triggers
 * layout. Requires transform-origin: 0 0.
 */
export function placeRect(el: HTMLElement, base: Rect, to: Rect, radius = 0) {
  const s = Math.max(to.w / base.w, to.h / base.h) || 0.0001;
  const cx = Math.max(0, (base.w - to.w / s) / 2);
  const cy = Math.max(0, (base.h - to.h / s) / 2);
  el.style.transform = `translate3d(${to.x - base.x - cx * s}px, ${to.y - base.y - cy * s}px, 0) scale(${s})`;
  el.style.clipPath = `inset(${cy}px ${cx}px round ${radius / s}px)`;
}

/**
 * Like placeRect, but the visible part is a polygon given in fractions of `to`
 * (0,0 is its top left, 1,1 its bottom right). The content still covers `to`.
 */
export function placeShape(el: HTMLElement, base: Rect, to: Rect, points: [number, number][]) {
  const s = Math.max(to.w / base.w, to.h / base.h) || 0.0001;
  const cx = Math.max(0, (base.w - to.w / s) / 2);
  const cy = Math.max(0, (base.h - to.h / s) / 2);
  el.style.transform = `translate3d(${to.x - base.x - cx * s}px, ${to.y - base.y - cy * s}px, 0) scale(${s})`;
  const w = to.w / s;
  const h = to.h / s;
  el.style.clipPath = `polygon(${points.map(([x, y]) => `${(cx + x * w).toFixed(2)}px ${(cy + y * h).toFixed(2)}px`).join(", ")})`;
}
