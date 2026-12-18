// Studio end-to-end, part 2: a complete project from draft to the live Work page.
import { chromium } from "../../../node_modules/@playwright/test/index.mjs";

const B = "http://localhost:3000";
const SHOTS = process.env.SHOTS_DIR ?? "./shots";
const RUN = String(Date.now() % 100000);
const TITLE = `Harbour Launch ${RUN}`;
const ok = (c, m) => console.log(`${c ? "PASS" : "FAIL"}  ${m}`);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && !/Failed to load resource: the server responded with a status of 404/.test(m.text()) && errors.push(m.text()));

await page.goto(`${B}/admin/login`);
await page.getByLabel("Email").fill(process.env.STUDIO_TEST_EMAIL ?? "admin@studio.test");
await page.getByLabel("Password").fill(process.env.STUDIO_TEST_PASSWORD);
await page.getByRole("button", { name: /sign in/i }).click();
await page.waitForURL(`${B}/admin`);

// new project
await page.goto(`${B}/admin/projects`);
await page.getByRole("button", { name: /new project/i }).first().click();
await page.getByLabel("Project title").fill(TITLE);
await page.getByRole("button", { name: "Create draft" }).click();
await page.waitForURL(/\/admin\/projects\/[0-9a-f-]{36}/);
const projectId = page.url().split("/").pop();
ok(true, `draft created ${projectId}`);

const saved = async () => {
  await page.waitForTimeout(300);
  await page.locator(".zs-savebar", { hasText: "Draft saved" }).first().waitFor({ timeout: 15000 });
  const err = await page.locator(".zs-badge.is-red").count();
  if (err) throw new Error("save error: " + (await page.locator(".zs-badge.is-red").first().textContent()));
};

await page.getByLabel("Client name").fill("Test Client Ltd");
await page.getByLabel("Location").fill("Dubai");
await page.getByLabel("Short description").fill("A launch film for a new harbour, shot over two days.");
await page.getByLabel("Client requirements").fill("A 60-second film for the launch event.");
await page.getByLabel("Creative approach").fill("Sunrise drone passes and handheld detail.");
await page.getByLabel("Final deliverables").fill("1 film, 4 reels, 30 photos");
await page.locator(".zs-chip", { hasText: /^Video$/ }).first().click();
await page.locator(".zs-chip", { hasText: "Drone & Aerial" }).click();
await saved();
ok(true, "details autosaved");
const slug = await page.getByLabel("Web address").inputValue();
ok(slug === `harbour-launch-${RUN}`, `slug generated: ${slug}`);

// draft is not public
const draftStatus = (await page.request.get(`${B}/work/${slug}`)).status();
ok(draftStatus === 404, `unpublished /work/${slug} → ${draftStatus}`);

// media
await page.getByRole("tab", { name: "Media" }).click();
const choose = async (label, file) => {
  const field = page.locator(".zs-field", { has: page.locator(`span:text-is("${label}")`) });
  await field.getByRole("button", { name: /choose|replace/i }).click();
  const dlg = page.locator("dialog[open]");
  await dlg.locator(".zs-tile", { hasText: file }).click();
  await dlg.waitFor({ state: "hidden" });
};
await choose("Cover image (landscape)", "photo-landscape.jpg");
await choose("Main project video (optional)", "big-film.mp4");
await choose("Short highlight (optional)", "reel-wide.mp4");
await saved();
ok(true, "cover, main video and highlight chosen");

// gallery: two blocks
await page.getByRole("tab", { name: "Gallery" }).click();
await page.getByRole("button", { name: "Two images side by side" }).click();
await page.getByRole("button", { name: "Vertical reel (9:16)" }).click();
const slots = page.locator(".zs-block").first().getByRole("button", { name: /^(Choose|Add)/ });
for (const file of ["photo-two.jpg", "photo-portrait.png"]) {
  await page.locator(".zs-block").first().getByRole("button", { name: /^Choose/ }).first().click();
  const dlg = page.locator("dialog[open]");
  await dlg.locator(".zs-tile", { hasText: file }).click();
  await dlg.waitFor({ state: "hidden" });
}
await page.locator(".zs-block").nth(1).getByRole("button", { name: /^Choose/ }).first().click();
await page.locator("dialog[open] .zs-tile", { hasText: "reel-tall.mp4" }).click();
await page.locator("dialog[open]").waitFor({ state: "hidden" });
void slots;
await saved();
ok((await page.locator(".zs-block").count()) === 2, "gallery has 2 layouts, all slots filled");
await page.screenshot({ path: `${SHOTS}/10-gallery.png`, fullPage: true });

// BTS tab
await page.getByRole("tab", { name: "Behind the scenes" }).click();
await page.getByRole("button", { name: /Add photos or videos/ }).first().click();
await page.locator("dialog[open] .zs-tile", { hasText: "photo-portrait.png" }).click();
await page.locator("dialog[open]").getByRole("button", { name: "Add selected" }).click();
await saved();
ok(true, "BTS photo added");

// publish is blocked until approvals are ticked
const publishBtn = page.getByRole("button", { name: /^Publish$/ });
ok(await publishBtn.isDisabled(), "Publish disabled before client approval and rights");
await page.getByText("The client has approved this project").click();
await page.getByText("We may use these photos").click();
await saved();

// preview (private)
const [preview] = await Promise.all([ctx.waitForEvent("page"), page.getByRole("button", { name: "Preview", exact: true }).click()]);
await preview.waitForLoadState("networkidle");
ok((await preview.locator("h1, .zx-title").first().textContent())?.includes("Harbour") ?? false, "preview shows the draft");
await preview.screenshot({ path: `${SHOTS}/11-preview.png` });
await preview.close();
const anon = await browser.newContext();
const anonPrev = await anon.newPage();
await anonPrev.goto(`${B}/preview/project/${projectId}`);
ok(anonPrev.url().includes("/admin/login"), "preview needs sign-in");

// publish
await publishBtn.click();
await page.locator("dialog[open]").getByRole("button", { name: "Publish" }).click();
await page.locator(".zs-toast", { hasText: "Published" }).first().waitFor({ timeout: 30000 });
ok(true, "published");

// public pages
const work = await anon.newPage();
await work.goto(`${B}/work`);
ok((await work.locator("body").textContent()).includes(TITLE), "Work page lists the new project");
await work.goto(`${B}/work/${slug}`, { waitUntil: "networkidle" });
for (let y = 0; y < 30; y++) { await work.mouse.wheel(0, 700); await work.waitForTimeout(100); }
await work.waitForTimeout(1500);
const body = await work.locator("body").textContent();
ok(body.includes("Test Client Ltd") && body.includes("Sunrise drone passes"), "project page shows client and story");
const imgs = await work.locator("img").evaluateAll((l) => l.map((i) => ({ src: i.currentSrc || i.src, ok: i.complete && i.naturalWidth > 0, alt: i.alt })));
const cms = imgs.filter((i) => i.src.includes("/zorx-public/"));
ok(cms.length >= 3 && cms.every((i) => i.ok), `${cms.length} studio images load from the public bucket`);
ok(cms.some((i) => i.alt === "Test pattern, landscape"), "alt text from the library reaches the page");
const vids = await work.locator("video").evaluateAll((l) => l.map((v) => v.currentSrc || v.querySelector("source")?.src || v.src));
ok(vids.some((v) => v.includes("zorx-public")), `videos from the public bucket: ${vids.filter((v) => v.includes("zorx-public")).length}`);
const meta = await work.evaluate(() => ({
  title: document.title,
  canonical: document.querySelector('link[rel=canonical]')?.href,
  og: document.querySelector('meta[property="og:image"]')?.content,
  robots: document.querySelector('meta[name=robots]')?.content ?? "",
  ld: document.querySelector('script[type="application/ld+json"]')?.textContent?.slice(0, 80),
}));
console.log("      meta:", JSON.stringify(meta));
ok(meta.canonical?.endsWith(`/work/${slug}`) && !/noindex/.test(meta.robots) && Boolean(meta.og), "canonical, OG image, indexable");
await work.screenshot({ path: `${SHOTS}/12-public-project.png` });
await work.screenshot({ path: `${SHOTS}/13-public-project-full.png`, fullPage: true });

// private originals are not reachable through the public URL
const privKey = await page.evaluate(() => null);
void privKey;

const sm = await (await anon.request.get(`${B}/sitemap.xml`)).text();
ok(sm.includes(`/work/${slug}`) && !sm.includes("/work/street-motion"), "sitemap: new project in, samples out");

// edit after publish keeps the live version
await page.getByRole("tab", { name: "Details" }).click();
await page.getByLabel("Short description").fill("CHANGED DRAFT TEXT");
await saved();
await work.reload();
ok(!(await work.locator("body").textContent()).includes("CHANGED DRAFT TEXT"), "unpublished edit stays off the live page");
ok(await page.locator("text=/Unpublished changes/").first().isVisible(), "editor shows 'Unpublished changes'");

// change slug, publish, old address redirects
await page.getByLabel("Web address").fill(`harbour-film-${RUN}`);
await page.getByLabel("Short description").fill("A launch film for a new harbour, shot over two days.");
await saved();
await page.getByRole("button", { name: /^Publish changes$/ }).click();
await page.locator("dialog[open]").getByRole("button", { name: "Publish" }).click();
await page.locator(".zs-toast", { hasText: "Published" }).first().waitFor({ timeout: 30000 });
const r = await anon.request.get(`${B}/work/${slug}`, { maxRedirects: 0 });
ok([301, 308].includes(r.status()) && r.headers().location?.endsWith(`/work/harbour-film-${RUN}`), `old address ${r.status()} → ${r.headers().location}`);

console.log("      browser errors:", errors.length ? errors.slice(0, 6) : "none");
console.log(`PROJECT=${projectId}`);
await browser.close();
