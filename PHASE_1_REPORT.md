# Phase 1 report

ZORX MEDIA website, 15 December 2026. Covers foundations, the page transition system and interaction prototypes. No final pages, branding or content are included. Nothing has been committed, pushed or deployed.

## Summary

- **Page transitions work**, including back, forward, rapid clicks and interruption, in Chromium, Firefox and WebKit.
- **Native scroll is the recommended default.** Lenis remains in the lab for a side-by-side feel test.
- **The start page transfers 422 kB**, against a 3 MB limit. This is a holding page, so the real homepage will be heavier.
- **Tests:** 104 passed and 1 was skipped in each of the last four full runs. One intermittent WebKit error is still unexplained (see Known issues).
- **No real phone, tablet or Safari has been tested.** The roadmap requires real phones before Phase 1 is closed.

## Run it

| Task | Command |
|---|---|
| Develop | `npm run dev` |
| Production build | `npm run build`, then `npm start` |
| Tests | `npm run build`, then `npm test` |
| Measurements | `npm start -- -p 3100`, then `npm run measure` |
| Rebuild placeholder media | `npm run assets` (needs Python, Pillow and ffmpeg) |

The prototypes are at `/lab`. They return 404 on Vercel production unless `ENABLE_LAB=1`, and are marked noindex.

## Completed

| Area | What exists | Where |
|---|---|---|
| Foundation | Next.js 16 App Router, React 19, TypeScript, Tailwind 4, linting | project root |
| Tokens | Colours, type, radii and breakpoints in one block | `src/app/globals.css` |
| Motion | Durations and easing tokens, GSAP setup, one hook that owns cleanup | `src/lib/motion/` |
| Transitions | Engine, page snapshot, scroll history, provider and link | `src/lib/transition/`, `src/providers/` |
| Preloader and hero | Counter, object trail, drag and drop, scroll scene | `/lab/hero` |
| Type and reveals | Rolling letters, text masks, image frames, staggers | `/lab/type` |
| Media | Hover previews, CSS cursors, expanding film player | `/lab/media` |
| Work cards | Mosaic, URL-based filter, card-to-page flight | `/lab/work` |
| Scroll | Native and Lenis on the same scene | `/lab/scroll` |
| Navigation | Hiding header, dropdown, phone menu | every page |

## Architecture decisions

1. **Scroll scenes use CSS `position: sticky`, not ScrollTrigger pinning.** The scroll height is in the server HTML, so nothing jumps on load and restored positions are valid at once. ScrollTrigger still drives the animation.
2. **All GSAP work goes through one hook, `useMotion`.** It reverts everything on unmount and does nothing under reduced motion.
3. **Content is visible without JavaScript.** Text already on screen at first load is not hidden and re-animated.
4. **The film player is a native `<dialog>`.** Focus trapping and Escape come from the browser.
5. **Dependencies are limited to** GSAP, `@gsap/react` and Lenis. Lenis is about 6 kB compressed and downloads only when selected in the lab.
6. **Motion values follow the reference measurements** in Part 1 of the animation blueprint, because this phase asked for a close match. This replaces some of the alternative ZORX values proposed in Part 2, including the "splice" transition.

## Page transition

**Approach: a frozen copy of the outgoing page, not the View Transitions API.**

Next.js's own guide says browser Back and Forward do not trigger view transition animations, and that elements taking part do not receive clicks during one. Both conflict with the requirements for back, forward and rapid navigation.

1. On click, the current page is copied into an inert, viewport-sized card and starts to leave.
2. Next.js changes the route as normal. Routing never waits for the animation.
3. When the new page is in the document, it is placed at the right scroll position and animated in.
4. Everything temporary is removed.

| Mode | Used for | Duration |
|---|---|---|
| Cut: shrink, slide, grow | Desktop | 1.2 s |
| Card flight | Opening a project card | 0.75 s |
| Fade | Phones, touch, narrow windows | about 0.4 s |
| None | Reduced motion, hidden tabs | instant |

- **Slow route:** the old page stays visible. After 10 seconds it falls back to a normal page load.
- **Another click before the new page arrives:** the same copy is kept and the destination changes.
- **A click during the entrance:** the entrance finishes immediately and the next transition begins.
- **Back and Forward:** scroll is restored per history entry, within 2 px in tests.

![Desktop transition](docs/phase-1/transition-desktop.jpg)
![Back, with scroll restored](docs/phase-1/transition-back.jpg)
![Card flight](docs/phase-1/transition-card-flight.jpg)

## Native scroll vs Lenis

Median of five runs in headless Chromium at 1440 × 900, on the same scene. "Touch" is simulated. Lenis was forced on for touch; normally it does not start there.

| Input | Engine | First movement | Page stops after last input | Scene stops after last input | Worst frame |
|---|---|---|---|---|---|
| Wheel | Native | 26 ms | 35 ms | 668 ms | 50 ms |
| Wheel | Lenis | 27 ms | 1085 ms | 1085 ms | 17 ms |
| Wheel, 4x slower CPU | Native | 27 ms | 37 ms | 670 ms | 33 ms |
| Wheel, 4x slower CPU | Lenis | 29 ms | 1086 ms | 1086 ms | 17 ms |
| Touch | Native | 19 ms | 6 ms | 619 ms | 83 ms |
| Touch | Lenis | 20 ms | 6 ms | 6 ms | 17 ms |
| Touch, 4x slower CPU | Native | 19 ms | 4 ms | 604 ms | 50 ms |
| Touch, 4x slower CPU | Lenis | 20 ms | 6 ms | 6 ms | 17 ms |

- **Smoothness: Lenis was slightly better.** Both averaged 59–60 fps. Native had at most one frame over 33 ms per run; Lenis had none.
- **Responsiveness: native was better on the wheel.** Both start equally fast, but with Lenis the page keeps moving for about a second after the wheel stops.
- **Touch:** page movement was equivalent. The 0.6 s scene difference comes from our 0.8 s smoothing on native, not from Lenis.
- **Reliability: native was simpler.** During testing Lenis carried on to its old target after a route change and opened the next page part-way down. That is fixed, but it is an extra case to maintain.

**Decision: native scroll, with 0.8 s smoothing on the animated scenes only.** It leaves the visitor in direct control and still gives scenes a soft finish. It also matches the reference, which ships Lenis but never starts it.

This is a judgement, not a clear win on every number. Feel is best judged by hand: compare both at `/lab/scroll` with a mouse and a trackpad.

Two measurements were inconclusive and did not influence the decision. Main-thread time was lower at 4x slowdown than at full speed, so it is not reliable. A test of scrolling while the page was blocked for 600 ms showed no difference, possibly because headless Chromium stops reporting frames.

## Performance

Production build, headless Chromium, local server. These are lab figures, not field data.

| Page | Device | Transfer | JavaScript | LCP |
|---|---|---|---|---|
| Start page | Desktop | 422 kB | 263 kB | 0.04 s |
| Start page | Phone, slow 4G, 4x slower CPU | 419 kB | 263 kB | 0.61 s |
| Hero | Desktop | 499 kB | 258 kB | 0.02 s |
| Hero, first visit | Phone, slow 4G, 4x slower CPU | 428 kB | 258 kB | 3.14 s |
| Work cards | Desktop | 554 kB | 258 kB | 0.08 s |
| Work cards | Phone, slow 4G, 4x slower CPU | 600 kB | 258 kB | 2.93 s |

- **Layout shift** was 0 everywhere except 0.0012 on the throttled hero.
- **Transitions** held 60 fps at normal speed and at 4x CPU slowdown, and 59 fps at 6x.
- **Work cards:** the first two images now load eagerly. That change came after these measurements.
- **Placeholder media** totals about 2.2 MB on disk. Loops load only near the screen or on hover. At most three play at once on desktop, and one on phones.

**The preloader has a cost.** On the throttled phone, hero LCP is 0.62 s without it and about 3.1 s with it, because the stickers it places count as the largest element. It appears only if assets take over 0.3 s, once per session, and stops waiting after 1.2 s. The slower reference timing is available only through the replay button. I recommend leaving the preloader off on phones in Phase 3.

## Browser tests

| Coverage | Chromium | Firefox | WebKit |
|---|---|---|---|
| Transitions, repeated and rapid navigation, interruption | Pass | Pass | Pass |
| Back, forward, scroll restoration, reload | Pass | Pass | Pass |
| Prototypes, film player, filter, menus, cursors | Pass | Pass | Pass |
| Seven widths: 1920, 1440, 1024, 768, 430, 390, 360 | Pass | Pass | Pass |
| Reduced motion, no JavaScript | Pass | Pass | Pass |
| Cleanup: listeners, triggers and tweens do not grow over three laps | Pass | Pass | Pass |
| Simulated phone touch | Pass (Pixel 7) | Not available | Pass (iPhone 14) |

- Every test also fails on an uncaught error or console error. The one exception is WebKit's message about cancelled prefetches.
- The skipped check is opening a link in a new tab with a modifier key in WebKit, which Playwright does not reproduce.
- Type checking, linting and the production build pass.

### Not tested

- **Real Safari, iPhone, iPad or Android.** Playwright's WebKit is not Safari, and simulated touch does not cover momentum, the moving address bar, the iOS edge-swipe, Low Power Mode or real video decoding.
- **Screen readers.** Keyboard and focus behaviour is tested; spoken output is not.
- **Real networks and the Vercel environment.**

## Screenshots

![Hero scroll scene](docs/phase-1/hero-scroll-scene.jpg)
![Preloader at reference speed](docs/phase-1/preloader.jpg)
![Object trail](docs/phase-1/object-trail.jpg)
![Film player](docs/phase-1/film-player.jpg)
![Hero at seven widths](docs/phase-1/responsive-hero.jpg)
![Work cards at seven widths](docs/phase-1/responsive-work.jpg)
![Media at seven widths](docs/phase-1/responsive-media.jpg)
![Transition page at seven widths](docs/phase-1/responsive-transitions-one.jpg)

## Known issues

1. **Intermittent WebKit error, cause unknown.** "The provided value is non-finite" appeared in two tests during one full run. It did not return in four more full runs or in 72 targeted repeats. The tests now record a stack trace if it does.
2. **Looping videos have no pause button.** WCAG 2.2.2 requires one for motion longer than five seconds. They do stop under reduced motion. This needs a design in Phase 2.
3. **The film player has no captions track.** The final showreel will need one if it contains speech.
4. **Content behind a transition is copied.** Very large pages will make the copy slower, so this should be re-measured with real pages.

## Branding and reference material

- The palette, typefaces (Archivo and Instrument Sans, both open licence), copy and media are temporary. "ZORX MEDIA" is set as plain text, not a logo.
- All images, loops, stickers and cursors were drawn for this project. No Cuetone assets, text or code are used.
- `docs/reference-captures/` is listed in `.gitignore` and `.vercelignore`. The folder is not a Git repository yet, so the Git rule takes effect once one is created.

## Remaining work

- Test on at least one iPhone and one mid-range Android phone.
- Compare native scroll and Lenis by hand and confirm the choice.
- Set up Vercel previews. This is in the roadmap for Phase 1 but was held back because nothing may be deployed without approval.

## Phase 2 readiness

**The code is ready for Phase 2**, and Phase 2 can start on placeholders. Phase 1 should not be signed off until the real-phone check is done.

| Needed from ZORX | Blocks |
|---|---|
| Logo files, brand colours and font approval | Final look of the design system |
| Service list | Services menu |
| Approval to create a Git repository and Vercel previews | Reviewing on real devices by link |
