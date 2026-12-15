/**
 * Keeps the navigation readable without outlines: reads what is really painted
 * behind each element and marks it data-tone="light" (white artwork) when that is
 * dark or blue. The colours themselves are in globals.css.
 */
const IDLE = 180; // ms between checks, for video playing under a still page
const SCROLL = 50; // ms between checks while scrolling
/** Switch point. By contrast ratio alone it is 0.18, but white reads better over busy mid-tone film. */
const EVEN = Math.log(0.3 + 0.05);
const N = 16; // pictures are read as a 16 x 16 thumbnail

type Thumb = { data: Uint8ClampedArray; at: number };
type Picture = HTMLImageElement | HTMLVideoElement;
const thumbs = new WeakMap<Picture, Thumb & { src: string }>();
let canvas: CanvasRenderingContext2D | null = null;

const linear = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminance = (r: number, g: number, b: number) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

function thumb(el: Picture, now: number) {
  const video = el instanceof HTMLVideoElement;
  const old = thumbs.get(el);
  if (old && old.src === el.currentSrc && (!video || now - old.at < IDLE - 20)) return old;
  if (video ? el.readyState < 2 : !el.complete || !el.naturalWidth) return null;
  canvas ??= Object.assign(document.createElement("canvas"), { width: N, height: N }).getContext("2d", { willReadFrequently: true });
  if (!canvas) return null;
  try {
    canvas.clearRect(0, 0, N, N);
    canvas.drawImage(el, 0, 0, N, N);
    const next = { data: canvas.getImageData(0, 0, N, N).data, at: now, src: el.currentSrc };
    thumbs.set(el, next);
    return next;
  } catch {
    return null;
  }
}

/** Luminance of a picture at a viewport point, or null where it is see-through or not loaded. */
function picture(el: Picture, x: number, y: number, now: number) {
  const t = thumb(el, now);
  const r = el.getBoundingClientRect();
  const [w, h] = el instanceof HTMLVideoElement ? [el.videoWidth, el.videoHeight] : [el.naturalWidth, el.naturalHeight];
  if (!t || !w || !h || !r.width || !r.height) return null;
  const fit = getComputedStyle(el).objectFit;
  const s = fit === "cover" ? Math.max(r.width / w, r.height / h) : fit === "contain" ? Math.min(r.width / w, r.height / h) : 0;
  const u = 0.5 + (x - r.left - r.width / 2) / (s ? w * s : r.width);
  const v = 0.5 + (y - r.top - r.height / 2) / (s ? h * s : r.height);
  if (u < 0 || u >= 1 || v < 0 || v >= 1) return null;
  const i = (Math.floor(v * N) * N + Math.floor(u * N)) * 4;
  return t.data[i + 3]! < 128 ? null : luminance(t.data[i]!, t.data[i + 1]!, t.data[i + 2]!);
}

function behind(x: number, y: number, own: Element, now: number) {
  for (const el of document.elementsFromPoint(x, y)) {
    if (own.contains(el) || !el.checkVisibility({ opacityProperty: true })) continue;
    if (el instanceof HTMLVideoElement || el instanceof HTMLImageElement) {
      const l = picture(el, x, y, now);
      if (l !== null) return l;
      continue;
    }
    const [r, g, b, a = 1] = (getComputedStyle(el).backgroundColor.match(/^rgba?\((.+)\)$/)?.[1] ?? "0 0 0 0").split(/[\s,/]+/).map(Number) as [number, number, number, number?];
    if (a > 0.5) return luminance(r, g, b);
  }
  return 1;
}

export function watchBackdrop(bar: HTMLElement, items: HTMLElement[]) {
  let last = 0;
  const check = () => {
    const now = performance.now();
    last = now;
    if (document.hidden) return;
    // Measured where the bar rests, so the colour is already right when a hidden bar slides back in.
    const away = bar.getBoundingClientRect().top;
    const found = items.map((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width) return null;
      let sum = 0;
      for (const fx of [0.1, 0.37, 0.63, 0.9]) for (const fy of [0.3, 0.7]) sum += Math.log(behind(r.left + r.width * fx, r.top - away + r.height * fy, bar, now) + 0.05);
      return sum / 8;
    });
    // Links lean towards their neighbours, so a row over one picture does not split into two colours.
    const links = found.filter((l, i) => l !== null && items[i]!.matches(".zx-link")) as number[];
    const row = links.reduce((a, l) => a + l, 0) / links.length;
    found.forEach((l, i) => {
      const el = items[i]!;
      if (l === null) return;
      const score = el.matches(".zx-link") ? (l + row) / 2 : l;
      // The margin stops flicker over moving pictures.
      if (score < EVEN + ("tone" in el.dataset ? 0.15 : -0.1)) el.dataset.tone = "light";
      else delete el.dataset.tone;
    });
  };
  const onScroll = () => performance.now() - last > SCROLL && check();
  check();
  const timer = window.setInterval(check, IDLE);
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    clearInterval(timer);
    window.removeEventListener("scroll", onScroll);
  };
}
