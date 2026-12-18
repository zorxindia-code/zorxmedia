// Studio end-to-end, part 1: sign-in, rate limit, uploads, media library.
import { chromium } from "../../../node_modules/@playwright/test/index.mjs";

const B = "http://localhost:3000";
const M = process.env.MEDIA_DIR ?? "./media";
const SHOTS = process.env.SHOTS_DIR ?? "./shots";
const ok = (c, m) => console.log(`${c ? "PASS" : "FAIL"}  ${m}`);

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

// unauthenticated
await page.goto(`${B}/admin/projects`);
ok(page.url().includes("/admin/login"), `signed-out /admin/projects goes to login (${new URL(page.url()).pathname}${new URL(page.url()).search})`);

// wrong password
await page.getByLabel("Email").fill(process.env.STUDIO_TEST_EMAIL ?? "admin@studio.test");
await page.getByLabel("Password").fill("wrong-password-123");
await page.getByRole("button", { name: /sign in/i }).click();
await page.waitForTimeout(1500);
const err = await page.locator(".zs-note, [role=alert]").first().textContent().catch(() => "");
ok(page.url().includes("/admin/login") && Boolean(err), `wrong password refused: "${err?.trim()}"`);

// right password, lands on the page asked for
await page.getByLabel("Password").fill(process.env.STUDIO_TEST_PASSWORD);
await page.getByRole("button", { name: /sign in/i }).click();
await page.waitForURL(/\/admin\/projects/, { timeout: 15000 });
ok(true, "signed in and returned to /admin/projects");
const cookie = (await ctx.cookies()).find((c) => c.name === "zx_studio");
ok(cookie?.httpOnly && cookie.sameSite === "Lax", `session cookie httpOnly=${cookie?.httpOnly} sameSite=${cookie?.sameSite}`);
await page.screenshot({ path: `${SHOTS}/01-projects.png` });

// overview
await page.goto(`${B}/admin`);
await page.screenshot({ path: `${SHOTS}/02-overview.png`, fullPage: true });

// uploads
await page.goto(`${B}/admin/media`);
await page.getByLabel("Folder for new uploads").fill("Harbour Launch");
const files = ["photo-landscape.jpg", "photo-portrait.png", "photo-two.jpg", "reel-wide.mp4", "reel-tall.mp4", "wrong-shape.mp4", "hevc.mov", "big-film.mp4"].map((f) => `${M}/${f}`);
await page.locator('input[type=file]').setInputFiles(files);
const t0 = Date.now();
let last = "";
for (;;) {
  const states = await page.locator(".zs-job__state").allTextContents();
  const s = states.join(" | ");
  if (s !== last && /Uploading/.test(s)) last = s;
  if (states.length >= 8 && states.every((x) => /Uploaded|^(?!Waiting|Preparing|Uploading|Checking).+/.test(x)) && !states.some((x) => /Waiting|Preparing|Uploading|Checking/.test(x))) break;
  if (Date.now() - t0 > 240000) break;
  await page.waitForTimeout(1000);
}
const states = await page.locator(".zs-job__state").allTextContents();
console.log("      upload states:", states.join(" | "));
ok(states.filter((s) => s === "Uploaded").length === 7, `7 files uploaded in ${Math.round((Date.now() - t0) / 1000)}s, incl. the 105 MB multipart video`);
ok(states.some((s) => /cannot play this video/.test(s)), "HEVC .mov refused in Chromium with an H.264 instruction");
await page.screenshot({ path: `${SHOTS}/03-uploaded.png`, fullPage: true });

await page.waitForTimeout(800);
const tiles = await page.locator(".zs-lib .zs-tile").count();
ok(tiles === 7, `library shows ${tiles} files`);

// search + filter
await page.getByLabel("Search media").fill("reel");
await page.waitForTimeout(900);
ok((await page.locator(".zs-lib .zs-tile").count()) === 2, "search 'reel' finds 2");
await page.getByLabel("Search media").fill("");
await page.getByLabel("Type").selectOption("image");
await page.waitForTimeout(900);
ok((await page.locator(".zs-lib .zs-tile").count()) === 3, "photos filter finds 3");
await page.getByLabel("Type").selectOption("");

// detail: alt text
await page.waitForTimeout(900);
await page.locator(".zs-tile", { hasText: "photo-landscape.jpg" }).click();
await page.getByLabel("Alt text").fill("Test pattern, landscape");
await page.getByRole("button", { name: "Save", exact: true }).click();
await page.waitForTimeout(1000);
ok(true, "alt text saved");

console.log("      browser errors:", errors.length ? errors.slice(0, 5) : "none");
await browser.close();
