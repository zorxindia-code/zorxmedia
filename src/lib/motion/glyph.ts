/**
 * The shape of an H, read from the real font: its ink box, stem width and
 * crossbar. Everything is in em, measured from the glyph origin and baseline,
 * so it scales to any font size on the page.
 */
export type HShape = { left: number; right: number; top: number; stem: number; barTop: number; barBottom: number };

const cache = new Map<string, HShape>();
const SIZE = 200;

export function measureH(font: { weight: string; family: string }): HShape | null {
  const key = `${font.weight} ${font.family}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE * 2;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  const ox = SIZE * 0.5;
  const base = SIZE * 1.5;
  ctx.font = `${font.weight} ${SIZE}px ${font.family}`;
  ctx.fillText("H", ox, base);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const ink = (x: number, y: number) => data[(y * canvas.width + x) * 4 + 3]! > 127;

  let l = canvas.width, r = -1, t = canvas.height, b = -1;
  for (let y = 0; y < canvas.height; y++)
    for (let x = 0; x < canvas.width; x++)
      if (ink(x, y)) {
        if (x < l) l = x;
        if (x > r) r = x;
        if (y < t) t = y;
        if (y > b) b = y;
      }
  if (r < 0) return null;
  // Stem: the run of ink from the left edge, a little below the top.
  const sy = Math.round(t + (b - t) * 0.12);
  let s = l;
  while (s <= r && ink(s, sy)) s++;
  // Crossbar: the run of ink down the middle column.
  const cx = Math.round((l + r) / 2);
  let bt = t;
  while (bt <= b && !ink(cx, bt)) bt++;
  let bb = bt;
  while (bb <= b && ink(cx, bb)) bb++;

  const em = (v: number) => v / SIZE;
  const shape = { left: em(l - ox), right: em(r + 1 - ox), top: em(t - base), stem: em(s - l), barTop: em(bt - base), barBottom: em(bb - base) };
  cache.set(key, shape);
  return shape;
}
