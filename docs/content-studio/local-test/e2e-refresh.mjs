// Does the public site change on the very first visit after Publish / Unpublish?
import { chromium } from "../../../node_modules/@playwright/test/index.mjs";
const B = "http://localhost:3000";
const id = process.argv[2];
const ok = (c, m) => console.log(`${c ? "PASS" : "FAIL"}  ${m}`);
const browser = await chromium.launch();
const ctx = await browser.newContext();
const page = await ctx.newPage();
await page.goto(`${B}/admin/login`);
await page.getByLabel("Email").fill(process.env.STUDIO_TEST_EMAIL ?? "admin@studio.test");
await page.getByLabel("Password").fill(process.env.STUDIO_TEST_PASSWORD);
await page.getByRole("button", { name: /sign in/i }).click();
await page.waitForURL(`${B}/admin`);
await page.goto(`${B}/admin/projects/${id}`);
const slug = await page.getByLabel("Web address").inputValue();
const pub = async () => {
  const work = await (await fetch(`${B}/work`)).text();
  const detail = await fetch(`${B}/work/${slug}`, { redirect: "manual" });
  const home = await (await fetch(`${B}/`)).text();
  return { work: work.includes("Harbour"), detail: detail.status, home: home.includes("Harbour") };
};
// warm the caches
await pub();
await pub();
console.log("before:", JSON.stringify(await pub()));

await page.getByRole("button", { name: "More actions" }).click();
await page.locator(".zs-menu__list").getByRole("button", { name: "Unpublish" }).click();
await page.locator("dialog[open]").getByRole("button", { name: /Unpublish/ }).click();
await page.locator(".zs-toast >> text=Unpublished.").first().waitFor({ timeout: 20000 });
const a = await pub();
console.log("first visit after unpublish:", JSON.stringify(a));
ok(!a.work && a.detail === 404, "gone everywhere on the first visit");

await page.reload();
await page.getByRole("button", { name: /^Publish$/ }).click();
await page.locator("dialog[open]").getByRole("button", { name: "Publish" }).click();
await page.locator(".zs-toast", { hasText: "Published" }).first().waitFor({ timeout: 30000 });
const b = await pub();
console.log("first visit after publish:", JSON.stringify(b));
ok(b.work && b.detail === 200, "back everywhere on the first visit");
await browser.close();
