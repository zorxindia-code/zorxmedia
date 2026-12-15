import { expect, open, test } from "./helpers";

const office = /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=Emarat/;

test("official contact details, in the page, footer and menu", async ({ page }) => {
  await open(page, "/contact");
  for (const area of [".zx-rows2", ".zx-footer", ".zx-menu"]) {
    const box = page.locator(area);
    await expect(box.locator('a[href="tel:+971543962660"]')).toHaveText("+971 54 396 2660");
    for (const href of [office, "https://www.instagram.com/zorx.media/", "https://www.zorxinteractiveagency.com/"]) {
      const link = box.locator('a[target="_blank"]').filter({ hasText: href === office ? "Emarat Atrium" : String(href).includes("instagram") ? /zorx\.media|Instagram/ : "ZORX Interactive Agency" });
      await expect(link).toHaveAttribute("href", href);
      await expect(link).toHaveAttribute("rel", /noopener/);
    }
  }
  await expect(page.locator("body")).not.toContainText(/coming soon|linkedin|facebook/i);
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(data).toMatchObject({ telephone: "+971543962660", address: { addressCountry: "AE" }, parentOrganization: { name: "ZORX Interactive Agency" } });
});

test("the brief form says plainly that nothing was sent", async ({ page }) => {
  await open(page, "/contact");
  const status = page.locator(".zx-form [role=status]");
  await expect(status).toContainText("does not send messages yet");
  await page.locator("[name=name]").fill("Test");
  await page.locator("[name=idea]").fill("An idea");
  await page.getByRole("button", { name: "Copy this brief" }).click();
  await expect(status).toContainText(/not sent|blocked copying/);
});
