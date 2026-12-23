import { expect, open, test } from "./helpers";

const sizes = [
  [1920, 1080],
  [1440, 900],
  [1024, 768],
  [768, 1024],
  [430, 932],
  [390, 844],
  [360, 740],
] as const;
const routes = ["/", "/work", "/work/never-say-no", "/services/film", "/services/photography", "/services/social", "/about", "/contact"];

for (const [width, height] of sizes) {
  test(`${width}px: no overflow, clipped text or small targets`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const route of routes) {
      await open(page, route);
      const report = await page.evaluate(() => {
        const w = document.documentElement.clientWidth;
        const shown = (e: Element) => (e as HTMLElement).checkVisibility({ opacityProperty: true, visibilityProperty: true });
        return {
          overflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - w,
          // Sticky scenes move type sideways on purpose and clip it.
          clipped: [...document.querySelectorAll("#page h1, #page h2, #page h3, #page p, #page a, #page button")]
            .filter((e) => shown(e) && !e.closest(".zx-scene, .zx-gallery, .zx-fan, .zx-stages, .zx-wall, .zx-skip") && !e.closest(".sr-only") && !e.matches(".sr-only"))
            .filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > w + 1 || r.left < -1); })
            .map((e) => e.textContent?.slice(0, 30)),
          small: w >= 900 ? [] : [...document.querySelectorAll("header a, header button, #page a, #page button")]
            .filter(shown).filter((e) => e.getBoundingClientRect().height < 24).map((e) => e.textContent?.slice(0, 30)),
        };
      });
      expect(report, route).toEqual({ overflow: 0, clipped: [], small: [] });
    }
  });
}
