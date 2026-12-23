import { expect, expectClean, heading, open, settled, test } from "./helpers";

const routes = ["/", "/work", "/work/never-say-no", "/services/film", "/services/photography", "/services/aerial", "/services/social", "/about", "/contact"];

test("every page loads clean at desktop and phone widths, with the logo", async ({ page }) => {
  for (const [width, height] of [[1440, 900], [390, 844]] as const) {
    await page.setViewportSize({ width, height });
    for (const route of routes) {
      await open(page, route);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), route).toBeLessThanOrEqual(0);
      const logo = page.locator(".zx-mark img");
      await expect(logo).toBeVisible();
      expect(await logo.evaluate((i: HTMLImageElement) => Math.abs(i.clientWidth / i.clientHeight - i.naturalWidth / i.naturalHeight))).toBeLessThan(0.05);
    }
  }
});

test("preloader runs once per session on desktop", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".zx-load")).toBeVisible();
  await expect(page.locator(".zx-load")).toBeHidden({ timeout: 9000 });
  await expect(page.locator(".zx-hero__frame")).toBeVisible();
  await page.reload();
  await settled(page);
  await expect(page.locator(".zx-load")).toBeHidden();
});

test("card opens its project, next project sweeps in, back and forward return", async ({ page }) => {
  await open(page, "/work");
  await page.locator('a[href="/work/urban-crumb"]').click();
  await expect(heading(page)).toHaveText(/Urban Crumb/);
  await expectClean(page);
  await page.locator("[data-card]", { hasText: "Next project" }).click();
  await expect(page).toHaveURL(/never-say-no$/);
  await expect(heading(page)).toHaveText(/Never Say No/);
  await expectClean(page);
  await page.goBack();
  await expect(heading(page)).toHaveText(/Urban Crumb/);
  await page.goForward();
  await expect(heading(page)).toHaveText(/Never Say No/);
  await expectClean(page);
  await page.goBack();
  await expect(heading(page)).toHaveText(/Urban Crumb/);
  await expectClean(page);
  await page.goBack();
  await expect(heading(page)).toHaveText("Made to be watched");
  await expectClean(page);
});

test("pause control stops every loop and is remembered", async ({ page }) => {
  await open(page, "/contact");
  const playing = () => page.evaluate(() => [...document.querySelectorAll("video")].some((v) => !v.paused));
  await expect.poll(playing).toBe(true);
  await page.getByRole("button", { name: "Pause moving pictures" }).click();
  await expect.poll(playing).toBe(false);
  await page.reload();
  await settled(page);
  await page.waitForTimeout(800);
  expect(await playing()).toBe(false);
});

test("filter from a service page, dropdown menu and phone menu", async ({ page }) => {
  await open(page, "/work?service=social");
  await expect(page.locator(".zx-grid > li")).toHaveCount(12);
  await page.getByRole("button", { name: /^All/ }).click();
  await expect(page.locator(".zx-grid > li")).toHaveCount(18);
  await page.locator(".zx-drop-root button").click();
  await page.locator('.zx-drop a[href="/services/aerial"]').click();
  await expect(page).toHaveURL(/aerial$/);
  await expectClean(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".zx-burger").click();
  await page.locator('.zx-menu a[href="/about"]').click();
  await expect(page).toHaveURL(/about$/);
  await expectClean(page);
  await expect(page.locator(".zx-menu")).toBeHidden();
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test("no preloader", async ({ page }) => {
    await page.goto("/");
    expect(await page.evaluate(() => document.documentElement.dataset.intro)).toBeUndefined();
    await expect(page.locator(".zx-load")).toBeHidden();
  });
});

test("sample reel opens and Escape closes it", async ({ page }) => {
  await open(page, "/about");
  await page.getByRole("button", { name: /Play the sample reel/ }).click();
  await expect(page.getByRole("dialog")).toHaveAttribute("data-ready", "");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("one service is active at a time, and rests clean after fast passes", async ({ page, isMobile }) => {
  test.skip(isMobile, "hover only");
  await page.addInitScript(() => sessionStorage.setItem("zx:intro", "1"));
  await open(page, "/");
  const rows = page.locator(".zx-services > li");
  await expect(rows).toHaveText([/Video/, /Photography/, /Drone/, /Social Media/]);
  await page.locator(".zx-services").evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 120, behavior: "instant" }));
  const code = rows.nth(0).locator(".zx-rec__code");
  await rows.nth(0).hover();
  await expect(code).not.toHaveText("00:00:00:00");
  for (const i of [1, 2, 3, 1, 3, 0, 2, 3]) await rows.nth(i).hover();
  await expect(page.locator(".zx-services > [data-active]")).toHaveCount(1);
  await expect(rows.nth(3).locator(".zx-react").first()).toBeVisible();
  await page.mouse.move(5, 5);
  await expect(page.locator(".zx-services > [data-active]")).toHaveCount(0);
  for (const extra of [".zx-rec", ".zx-focus > i", ".zx-craft", ".zx-react"]) await expect(page.locator(extra).first()).toBeHidden();
  await expect(code).toHaveText("00:00:00:00");
});

test("project covers are real photos, not numbered placeholders", async ({ page }) => {
  for (const route of ["/", "/work", "/work/never-say-no"]) {
    await open(page, route);
    const cards = page.locator("[data-card]");
    expect(await cards.count()).toBeGreaterThan(0);
    await expect(cards.first().locator("img")).toBeVisible();
    // Every live project ships a cover, so no card falls back to the numbered placeholder.
    await expect(page.locator(".zx-pp__n")).toHaveCount(0);
  }
});

test("reloading part-way down comes back in place, on desktop and phone", async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const path of ["/", "/work"]) {
      await open(page, path);
      await page.evaluate(() => window.scrollTo(0, 900));
      await page.waitForTimeout(600);
      await page.reload();
      await expect(page.locator("html")).not.toHaveAttribute("data-restore");
      await expect(page.locator("#page")).toHaveCSS("opacity", "1");
      expect(Math.abs((await page.evaluate(() => window.scrollY)) - 900)).toBeLessThan(5);
    }
  }
});
