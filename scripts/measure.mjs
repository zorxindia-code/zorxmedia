/**
 * Local performance measurements. Start a production server first:
 *   npm run build && npm start -- -p 3100
 *   npm run measure -- http://localhost:3100
 * Lab numbers from headless Chromium on this machine, not field data.
 */
import { chromium, devices } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:3100";
const browser = await chromium.launch();
const desktop = { viewport: { width: 1440, height: 900 } };
const kb = (n) => Math.round(n / 1024);
const pct = (list, p) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * p))] ?? 0;
const round = (n, d = 1) => Number(n.toFixed(d));
const median = (list) => pct(list, 0.5);

async function page(options, cpu = 1) {
  const context = await browser.newContext(options);
  const p = await context.newPage();
  const cdp = await context.newCDPSession(p);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  return { p, cdp, close: () => context.close() };
}

// ------------------------------------------------------------------ transfer
async function transfer(path, options, throttled) {
  const { p, cdp, close } = await page(options, throttled ? 4 : 1);
  await cdp.send("Network.enable");
  if (throttled) await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6e6 / 8) * 1, uploadThroughput: 750e3 / 8 });
  const types = {};
  const kind = {};
  cdp.on("Network.responseReceived", (e) => (kind[e.requestId] = e.type));
  cdp.on("Network.loadingFinished", (e) => (types[kind[e.requestId] ?? "Other"] = (types[kind[e.requestId] ?? "Other"] ?? 0) + e.encodedDataLength));
  await p.addInitScript(() => {
    window.m = { lcp: 0, cls: 0, long: 0 };
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.m.lcp = e.startTime))).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && (window.m.cls += e.value))).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.m.long += Math.max(0, e.duration - 50)))).observe({ type: "longtask", buffered: true });
  });
  await p.goto(base + path, { waitUntil: "load" });
  await p.waitForTimeout(3500);
  const m = await p.evaluate(() => window.m);
  await close();
  const total = Object.values(types).reduce((a, b) => a + b, 0);
  return { total: kb(total), js: kb(types.Script ?? 0), img: kb(types.Image ?? 0), media: kb(types.Media ?? 0), font: kb(types.Font ?? 0), lcp: Math.round(m.lcp), cls: round(m.cls, 4), blocking: Math.round(m.long) };
}

console.log("\n## Transfer (kB) and loading");
const rows = {};
for (const path of ["/", "/lab/hero", "/lab/work", "/lab/media"]) {
  rows[`${path} desktop`] = await transfer(path, desktop);
  rows[`${path} phone`] = await transfer(path, devices["Pixel 7"]);
  rows[`${path} phone, slow 4G + 4x CPU`] = await transfer(path, devices["Pixel 7"], true);
}
console.table(rows);

// ------------------------------------------------------------ frame sampling
const sample = (p) => p.evaluate(() => {
  const f = (window.f = { on: true, t: [] });
  const tick = (t) => {
    f.t.push(t);
    if (f.on) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});
const frames = async (p) => {
  const t = await p.evaluate(() => ((window.f.on = false), window.f.t));
  const d = t.slice(1).map((v, i) => v - t[i]);
  return { fps: Math.round(1000 / (d.reduce((a, b) => a + b, 0) / d.length)), p95: round(pct(d, 0.95)), worst: round(Math.max(...d)), over33: d.filter((x) => x > 34).length };
};

console.log("\n## Page transition frames (after a warm-up navigation)");
const trans = {};
for (const [name, options, cpu] of [["desktop 1x", desktop, 1], ["desktop 4x", desktop, 4], ["desktop 6x", desktop, 6], ["phone 4x", devices["Pixel 7"], 4]]) {
  const { p, close } = await page(options, cpu);
  await p.goto(base + "/lab/transitions/one");
  await p.waitForTimeout(2500);
  const runs = [];
  for (const to of ["two", "three", "four", "one"]) {
    await sample(p);
    await p.evaluate((s) => document.querySelector(`#page a[href$="/${s}"]`).click(), to);
    await p.waitForTimeout(1600);
    runs.push(await frames(p));
    await p.waitForTimeout(900);
  }
  trans[name] = Object.fromEntries(["fps", "p95", "worst", "over33"].map((k) => [k, median(runs.slice(1).map((r) => r[k]))]));
  await close();
}
console.table(trans);

// ----------------------------------------------------------- native vs Lenis
async function engine(mode, cpu, input) {
  const { p, cdp, close } = await page({ ...desktop, hasTouch: input === "touch" }, cpu);
  await cdp.send("Performance.enable");
  await p.goto(base + "/lab/scroll?force");
  await p.waitForTimeout(1500);
  if (mode === "lenis") await p.locator("button", { hasText: "Lenis" }).click();
  await p.waitForTimeout(800);
  if ((await p.evaluate(() => window.__zx.mode())) !== mode) throw new Error(`engine did not switch to ${mode}`);
  await p.mouse.move(720, 640);
  await p.evaluate(() => {
    const scene = document.querySelector("[data-panel]");
    const log = (window.log = []);
    window.input = [];
    for (const t of ["wheel", "touchmove"]) window.addEventListener(t, (e) => window.input.push(e.timeStamp), { capture: true, passive: true });
    let last = [scrollY, ""];
    const tick = (t) => {
      const now = [scrollY, getComputedStyle(scene).transform];
      log.push([t, now[0], now[1] !== last[1]]);
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await sample(p);
  const metric = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
  const a = await metric();
  if (input === "wheel") {
    for (let i = 0; i < 20; i++) {
      await p.mouse.wheel(0, 100);
      await p.waitForTimeout(45);
    }
  } else await cdp.send("Input.synthesizeScrollGesture", { x: 720, y: 640, yDistance: -500, gestureSourceType: "touch", speed: 900, repeatCount: 3, repeatDelayMs: 60 });
  await p.waitForTimeout(2500);
  const b = await metric();
  const f = await frames(p);
  const r = await p.evaluate(() => {
    const { log, input } = window;
    const first = input[0];
    const final = input[input.length - 1];
    const start = log.find((l, i) => i && l[0] >= first && l[1] !== log[i - 1][1]);
    const moves = log.filter((l, i) => i && l[1] !== log[i - 1][1]);
    const scene = log.filter((l) => l[2]);
    return { respond: start[0] - first, scrollStops: moves.at(-1)[0] - final, sceneStops: scene.at(-1)[0] - final, y: scrollY };
  });
  await close();
  return { ...f, "first move ms": round(r.respond), "scroll stops ms": Math.round(r.scrollStops), "scene stops ms": Math.round(r.sceneStops), "main thread ms": Math.round((b.TaskDuration - a.TaskDuration) * 1000), "script ms": Math.round((b.ScriptDuration - a.ScriptDuration) * 1000), travelled: Math.round(r.y) };
}
console.log("\n## Native vs Lenis (median of 5 runs; negative 'stops' means it ended before the last input)");
const versus = {};
for (const input of ["wheel", "touch"])
  for (const cpu of [1, 4])
    for (const mode of ["native", "lenis"]) {
      const runs = [];
      for (let i = 0; i < 5; i++) runs.push(await engine(mode, cpu, input));
      versus[`${input} ${cpu}x ${mode}`] = Object.fromEntries(Object.keys(runs[0]).map((k) => [k, median(runs.map((r) => r[k]))]));
    }
console.table(versus);

// ------------------------------------------------ does scrolling survive a busy page?
async function busy(mode) {
  const { p, cdp, close } = await page(desktop);
  await p.goto(base + "/lab/scroll");
  await p.waitForTimeout(1200);
  if (mode === "lenis") await p.locator("button", { hasText: "Lenis" }).click();
  await p.waitForTimeout(600);
  await p.mouse.move(720, 640);
  const seen = [];
  cdp.on("Page.screencastFrame", (e) => {
    seen.push([e.metadata.timestamp * 1000, e.metadata.scrollOffsetY]);
    cdp.send("Page.screencastFrameAck", { sessionId: e.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 20, maxWidth: 300 });
  const block = p.evaluate(() => new Promise((ok) => setTimeout(() => {
    const from = Date.now();
    while (Date.now() - from < 600);
    ok([from, Date.now()]);
  }, 300)));
  for (let i = 0; i < 16; i++) {
    // Do not await the ack: a blocked page cannot send one.
    cdp.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 720, y: 640, deltaX: 0, deltaY: 60 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 50));
  }
  const [from, to] = await block;
  await p.waitForTimeout(600);
  const inside = seen.filter(([t]) => t > from + 40 && t < to);
  await close();
  return new Set(inside.map(([, y]) => Math.round(y))).size;
}
console.log("\n## Distinct scroll positions presented while the main thread was blocked for 600 ms");
for (const mode of ["native", "lenis"]) console.log(mode, median([await busy(mode), await busy(mode), await busy(mode)]));

await browser.close();
