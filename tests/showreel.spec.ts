import type { Page } from "@playwright/test";
import { expect, open, test } from "./helpers";

const time = (page: Page, s: string) => page.locator(s).evaluate((v: HTMLVideoElement) => v.currentTime);
/** Really moving, not a poster: the clock advances and the picture is shown. */
async function expectMoving(page: Page, s: string) {
  await expect.poll(() => time(page, s), { timeout: 15_000 }).toBeGreaterThan(0.2);
  const before = await time(page, s);
  await expect.poll(() => time(page, s)).not.toBe(before);
  await expect(page.locator(s)).toHaveCSS("opacity", "1");
}
const wide = ".zx-studio__wide video";
const tall = ".zx-studio__tall video";

test("showreel plays in the hero, in the intro and back again", async ({ page }) => {
  await open(page, "/");
  await expectMoving(page, wide);
  await page.evaluate(() => window.scrollTo(0, window.innerHeight * 2.25));
  await expect(page.locator(".zx-hero__frame")).toHaveAttribute("data-portrait", "");
  await expectMoving(page, tall);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expectMoving(page, wide);
});

test("an old saved pause no longer freezes the showreel", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("zx:paused", "1"));
  await open(page, "/");
  await expectMoving(page, wide);
});

test("refused autoplay starts at the first touch or key press", async ({ page }) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    let allowed = false;
    window.addEventListener("pointerup", () => (allowed = true), true);
    HTMLMediaElement.prototype.play = function () {
      return allowed ? play.call(this) : Promise.reject(new DOMException("", "NotAllowedError"));
    };
  });
  await open(page, "/");
  await page.waitForTimeout(500);
  expect(await time(page, wide)).toBe(0);
  await page.mouse.click(700, 300);
  await expectMoving(page, wide);
});

test("the player opens the full reel with sound", async ({ page }) => {
  await open(page, "/");
  await page.locator(".zx-hero__frame").click();
  const film = page.locator(".zx-film__frame video");
  await expectMoving(page, ".zx-film__frame video");
  expect(await film.evaluate((v: HTMLVideoElement) => [v.muted, v.volume, v.videoWidth, v.videoHeight, Math.round(v.duration * 10) / 10])).toEqual([false, 1, 1080, 1920, 18.6]);
});
