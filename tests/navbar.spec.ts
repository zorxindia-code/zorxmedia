import { expect, open, test } from "./helpers";

test("navbar is black on white, white on blue and dark, with no outline", async ({ page }) => {
  await open(page, "/work");
  const links = page.locator(".zx-header__bar .zx-link:visible");
  const logo = page.locator(".zx-header__bar .zx-logo");
  await expect(logo).toHaveCSS("filter", "invert(0)");
  for (const l of await links.all()) {
    await expect(l).toHaveCSS("color", "rgb(10, 10, 11)");
    await expect(l).toHaveCSS("-webkit-text-stroke-width", "0px");
  }
  // Put the first row of cards, one blue and one black, behind the bar.
  await page.evaluate(() => window.scrollTo(0, document.querySelector(".zx-grid")!.getBoundingClientRect().top + window.scrollY + 60));
  await expect(logo).toHaveCSS("filter", "invert(1)");
  for (const l of await links.all()) await expect(l).toHaveCSS("color", "rgb(255, 255, 255)");
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(logo).toHaveCSS("filter", "invert(0)");
});
