import { expect, expectClean, heading, open, scrollTo, settled, test, y } from "./helpers";

const go = (page: import("@playwright/test").Page, name: string) => page.locator("#page").getByRole("link", { name: `Page ${name}` }).first().click();

test("outgoing page stays visible until the exit ends, and no frame is blank", async ({ page }) => {
  await open(page, "/lab/transitions/one");
  // Sample every frame: something must always be on screen at (near) full opacity.
  await page.evaluate(() => {
    const log: { old: boolean; live: boolean; overflow: number }[] = [];
    (window as unknown as { log: typeof log }).log = log;
    const start = performance.now();
    const tick = () => {
      const card = document.querySelector<HTMLElement>(".zx-card:not(.is-frame)");
      const live = document.querySelector<HTMLElement>("#page")!;
      log.push({
        old: !!card && card.textContent!.includes("Page one") && card.getBoundingClientRect().right > 0,
        live: getComputedStyle(live).opacity === "1",
        overflow: document.documentElement.scrollWidth - innerWidth,
      });
      if (performance.now() - start < 1900) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await go(page, "two");
  await page.waitForTimeout(2000);
  const log = await page.evaluate(() => (window as unknown as { log: { old: boolean; live: boolean; overflow: number }[] }).log);
  expect(log.filter((f) => f.old).length).toBeGreaterThan(15);
  expect(log.filter((f) => !f.old && !f.live)).toEqual([]);
  expect(Math.max(...log.map((f) => f.overflow))).toBeLessThanOrEqual(0);
  await expect(heading(page)).toHaveText("Page two");
  await expectClean(page);
});

test("repeated navigation across routes leaves nothing behind", async ({ page }) => {
  await open(page, "/lab/transitions/one");
  const names = ["two", "three", "four", "one"];
  for (let i = 0; i < 12; i++) {
    const name = names[i % 4]!;
    await scrollTo(page, 0);
    await go(page, name);
    await expect(heading(page)).toHaveText(`Page ${name}`);
    await expectClean(page);
  }
  await expect(page).toHaveTitle(/Transition one/);
});

test("rapid clicks: the last one wins", async ({ page }) => {
  await open(page, "/lab/transitions/one");
  await page.evaluate(() => {
    const hit = (s: string) => document.querySelector<HTMLElement>(`header a[href="${s}"]`)!.click();
    const list = ["/about", "/contact", "/work", "/contact", "/about"];
    list.forEach((s, i) => setTimeout(() => hit(s), i * 130));
  });
  await page.waitForTimeout(800);
  await expect(page).toHaveURL(/\/about$/);
  await expectClean(page);
  await expect(heading(page)).toContainText("Small crew");
});

test("a click during the entrance interrupts it", async ({ page }) => {
  await open(page, "/lab/transitions/one");
  await go(page, "two");
  await expect(page).toHaveURL(/two$/);
  await page.waitForTimeout(250);
  expect(await page.evaluate(() => window.__zx.busy())).toBe(true);
  await page.evaluate(() => document.querySelector<HTMLElement>('#page a[href$="/three"]')!.click());
  await expect(heading(page)).toHaveText("Page three");
  await expectClean(page);
});

test("back and forward animate and restore scroll", async ({ page }) => {
  await open(page, "/lab/transitions/one");
  await scrollTo(page, 900);
  const left = await y(page);
  await page.evaluate(() => document.querySelector<HTMLElement>('#page a[href$="/two"]')!.click());
  await expect(heading(page)).toHaveText("Page two");
  await settled(page);
  expect(await y(page)).toBe(0);
  await scrollTo(page, 500);
  const second = await y(page);

  await page.evaluate(() => history.back());
  await expect.poll(() => page.evaluate(() => window.__zx.busy())).toBe(true);
  await expect(heading(page)).toHaveText("Page one");
  await expectClean(page);
  expect(Math.abs((await y(page)) - left)).toBeLessThanOrEqual(2);

  await page.evaluate(() => history.forward());
  await expect(heading(page)).toHaveText("Page two");
  await expectClean(page);
  expect(Math.abs((await y(page)) - second)).toBeLessThanOrEqual(2);
});

test("rapid back and forward ends on the right page", async ({ page }) => {
  await open(page, "/lab/transitions/one");
  for (const n of ["two", "three", "four"]) {
    await scrollTo(page, 0);
    await go(page, n);
    await expect(heading(page)).toHaveText(`Page ${n}`);
    await settled(page);
  }
  await page.evaluate(() => {
    [-1, -1, 1, -1].forEach((d, i) => setTimeout(() => history.go(d), i * 160));
  });
  await page.waitForTimeout(1000);
  await expect(page).toHaveURL(/two$/);
  await expect(heading(page)).toHaveText("Page two");
  await expectClean(page);
});

test("reload keeps the scroll position", async ({ page }) => {
  await open(page, "/lab/transitions/one");
  await scrollTo(page, 900);
  await page.reload();
  await settled(page);
  await expect.poll(async () => Math.abs((await y(page)) - 900)).toBeLessThanOrEqual(2);
});

test("a slow route keeps the old page on screen, then completes", async ({ page }) => {
  await page.route(/_rsc=/, async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue().catch(() => {});
  });
  await page.goto("/lab/transitions/one");
  await settled(page);
  await go(page, "two");
  await page.waitForTimeout(700);
  expect(await page.locator(".zx-card").count()).toBeGreaterThan(0);
  await expect(heading(page)).toHaveText("Page two");
  await expectClean(page);
});

test("card media flies to the project page and back returns to the card", async ({ page }) => {
  await open(page, "/work");
  await scrollTo(page, 600);
  const left = await y(page);
  await page.evaluate(() => document.querySelector<HTMLElement>('a[href$="/dubai-halloween"]')!.click());
  await expect(page.locator(".zx-flyer")).toHaveCount(1);
  await expect(heading(page)).toHaveText(/Halloween in the Community/);
  await expectClean(page);
  await expect(page.locator("[data-flight-target]")).toBeVisible();
  await page.goBack();
  await expect(heading(page)).toHaveText("Made to be watched");
  await expectClean(page);
  expect(Math.abs((await y(page)) - left)).toBeLessThanOrEqual(2);
});

test("focus moves to the new page; modified clicks are left alone", async ({ page, context, browserName }) => {
  await open(page, "/lab/transitions/one");
  await page.locator('#page a[href$="/two"]').first().focus();
  await page.keyboard.press("Enter");
  await expect(heading(page)).toHaveText("Page two");
  await settled(page);
  await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("page");
  test.skip(browserName === "webkit", "Modifier-click opens no tab in Playwright WebKit");
  const tab = context.waitForEvent("page");
  await page.locator('#page a[href$="/three"]').first().click({ modifiers: ["ControlOrMeta"] });
  await (await tab).close();
  await expect(heading(page)).toHaveText("Page two");
});

test("animation and listener cleanup: counts do not grow", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { listeners: number };
    w.listeners = 0;
    const { addEventListener: add, removeEventListener: remove } = EventTarget.prototype;
    const live = new Map<string, Set<unknown>>();
    const ids = new WeakMap<object, number>();
    let n = 0;
    const key = (t: EventTarget, type: string, o: unknown) => `${type}:${typeof o === "object" && o ? !!(o as AddEventListenerOptions).capture : !!o}:${ids.get(t) ?? (ids.set(t, ++n), n)}`;
    const count = () => (w.listeners = [...live.values()].reduce((a, s) => a + s.size, 0));
    const global = (t: unknown) => t === window || t === document;
    EventTarget.prototype.addEventListener = function (type, fn, o) {
      const self = (this ?? window) as EventTarget;
      if (global(self) && !(typeof o === "object" && o?.once)) {
        const k = key(self, type, o);
        live.set(k, (live.get(k) ?? new Set()).add(fn));
        count();
      }
      return add.call(self, type, fn, o);
    };
    EventTarget.prototype.removeEventListener = function (type, fn, o) {
      const self = (this ?? window) as EventTarget;
      if (global(self)) {
        live.get(key(self, type, o))?.delete(fn);
        count();
      }
      return remove.call(self, type, fn, o as EventListenerOptions);
    };
  });
  await open(page, "/");
  const routes = ["/about", "/work", "/services/film", "/contact", "/"];
  const lap = async () => {
    for (const r of routes) {
      await page.evaluate((s) => document.querySelector<HTMLElement>(`header a[href="${s}"]`)!.click(), r);
      await expect(page).toHaveURL(new RegExp(`${r}$`));
      await settled(page);
    }
    await page.waitForTimeout(1800);
    return page.evaluate(() => ({ triggers: window.__zx.triggers(), tweens: window.__zx.tweens(), listeners: (window as unknown as { listeners: number }).listeners }));
  };
  const first = await lap();
  await lap();
  const third = await lap();
  expect(third.triggers).toBe(first.triggers);
  expect(third.tweens).toBeLessThanOrEqual(first.tweens);
  expect(third.listeners).toBeLessThanOrEqual(first.listeners);
});
