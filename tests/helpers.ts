import { expect, test as base, type Page } from "@playwright/test";

type Probe = { busy(): boolean; triggers(): number; tweens(): number; mode(): string; use(m: string): Promise<void>; refresh(): void };
declare global {
  interface Window {
    __zx: Probe;
  }
}

/** Every test fails on an uncaught error or console error, including hydration mismatches. */
export const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ page }, use) => {
      const problems: string[] = [];
      // WebKit reports prefetches cancelled by a full page load as errors. Nothing else is ignored.
      page.on("pageerror", (e) => {
        if (!/_rsc=.* due to access control checks/.test(e.message)) problems.push(`uncaught: ${e.message}\n${e.stack}`);
      });
      page.on("console", (m) => m.type() === "error" && !/_rsc=.* due to access control checks/.test(m.text()) && problems.push(m.text()));
      await use(problems);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

export const settled = (page: Page) => page.waitForFunction(() => window.__zx && !window.__zx.busy() && document.documentElement.dataset.intro === undefined);
export const open = async (page: Page, path: string) => {
  await page.goto(path);
  await settled(page);
};
export const y = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
export const scrollTo = async (page: Page, top: number) => {
  await page.evaluate((t) => window.scrollTo({ top: t, behavior: "instant" }), top);
  await page.waitForTimeout(250);
};
export const heading = (page: Page) => page.locator("#page h1");

/** Nothing left over from a transition: no clones, no inline styles, scrolling free. */
export const expectClean = async (page: Page) => {
  await settled(page);
  const state = await page.evaluate(() => ({
    stage: document.querySelector(".zx-stage")!.childElementCount,
    page: document.querySelector("#page")!.getAttribute("style") ?? "",
    header: (document.querySelector("[data-chrome]") as HTMLElement).style.opacity,
    cards: document.querySelectorAll(".zx-card, .zx-flyer").length,
  }));
  expect(state).toEqual({ stage: 0, page: "", header: "", cards: 0 });
};
