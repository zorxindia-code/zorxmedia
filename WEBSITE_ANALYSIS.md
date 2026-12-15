# Website Analysis: cuetone.co.nz

Reference study for the ZORX MEDIA portfolio. Inspected 15 December 2026.

- Reference: https://cuetone.co.nz/
- Developer case study: https://www.psychoactive.co.nz/work/cuetone-media
- Captures: [docs/reference-captures/](docs/reference-captures/)

## 1. How to read this document

Every finding carries an evidence tag.

| Tag | Meaning |
|---|---|
| **[R]** | Verified at runtime: seen or measured in a real browser |
| **[C]** | Verified in public code: read from the site's served CSS or JavaScript |
| **[S]** | Stated by the developer in their case study, not independently checked |
| **[A]** | Assumption or inference |

**Method.** Playwright with Chromium at 1440×900, 820×1180 (touch) and 390×844 (touch). Ten page types were captured at each size, plus scripted interaction sequences.

**Limits**
- Headless Chromium on one fast connection. Timings are indicative, not field data.
- Safari, Firefox and physical phones were not tested.
- Vimeo refused playback in the headless browser, so Vimeo-backed project films were seen opening but not playing. The self-hosted showreel was seen playing.
- The idle sticker curtain was triggered by simulating a hidden tab.
- One project page was surveyed in full. Others may use content blocks not listed here.
- The grid's share and like controls were not exercised.

## 2. Key findings

1. **The site does not run smooth scroll.** Lenis is in the bundle but is never started. Scrolling is native; a 600px wheel event landed in one step on all four pages tested. The soft feel comes from GSAP `scrub` values of 0.4 to 0.9. [R][C]
2. **There is no follower cursor.** Ten cursor variants ship in the code, but the live default is a set of static SVG cursors applied through CSS. [R][C]
3. **There is no WebGL.** No page contained a canvas. The effects are DOM transforms, `clip-path`, CSS masks and video. [R]
4. **One idea per page.** Each service page opens on its own concept rather than a shared template hero. Everything below the hero is shared. This is the main reason the site feels bespoke. [R][S]
5. **Phones get different choreography, not a scaled copy.** The page transition, hero, work grid and service lists all change below 900px. [R][C]
6. **It is heavy.** A cold home page load moved about 23MB before any scrolling. ZORX should beat this comfortably. [R]

## 3. Site map

| Route | Purpose | Desktop height |
|---|---|---|
| `/` | Home | 12,652px |
| `/projects` | Filterable grid, 49 projects | 10,702px |
| `/projects/[slug]` | Project detail | 5,805px (sample) |
| `/about` | Team and values | 7,132px |
| `/contact` | Contact details, no form seen | 2,285px |
| `/services/video` | Service | 13,976px |
| `/services/photography` | Service | 10,244px |
| `/services/drone` | Service | 12,921px |
| `/services/social-media` | Service | 14,768px |
| `/privacy`, `/terms` | Legal | not surveyed |
| 404 | Error page | 2,285px |

Heights are [R]. The bundle also contains internal routes (a style guide, alternate home pages and a curtain editor) that are not linked publicly. [C]

## 4. Sections by page

All [R] unless tagged.

**Home**
1. Sticker hero, pinned: headline, showreel tile, then studio intro
2. Services list in large type, each row linking to a service
3. Brand mark bridge, pinned: a thumbnail strip passes through the logo, then one clip grows out of it
4. Selected work: nine projects in alternating full-width and split rows
5. Client quotes with a logo rail
6. Full-width image band
7. Awards fan of seven cards
8. Footer

**Projects**: two-line heading, filter pills with counts, 12-column mosaic, footer.

**Project detail**: media hero with Play, short intro, large image, article with drop cap, gallery with counter, pull quotes, three related projects, footer.

**About**: "credits" hero cycling 15 team members, intro with showreel link, staggered four-column team wall, values statement with three columns, full-width photo, closing statement, footer.

**Contact**: heading with a rotating last word, three contact rows, framed video.

**Services, shared skeleton**: concept hero → statement → sticky "We do" list → head-of-department profile → page-specific set piece → project strip → FAQ → closing call to action → footer.

| Service | Concept hero | Own set piece |
|---|---|---|
| Video | Framed film, then a pinned sequence that stamps an X over a phrase | Script to Screen, five stages |
| Photography | Tilted photo wall behind the title | Four-step shoot plan; per-category photo viewer |
| Drone | Brackets in the headline open into the showreel | Flight-path arc, credentials, masked "creative / survey" type |
| Social | Rotating 3D box of vertical reels with rolling text | One shoot, every format: a frame that changes aspect ratio |

## 5. Design system

### 5.1 Layout [C]

| Property | Value |
|---|---|
| Max width | 1400px, rising to 1680, 1960 and 2240 at 1920, 2560 and 3360px viewports |
| Side padding | `clamp(20px, 4vw, 48px)` (about 68px left edge at 1440 [R]) |
| Grid gutter | `clamp(.75rem, 1.2vw, 1.25rem)` |
| Main breakpoint | 900px; secondary at 768 and 700px |
| Section spacing | `clamp(6rem, 11vw, 13rem)` |
| Text measure | 41.5rem |
| Corner radii | Large `clamp(1.25rem, 2.4vw, 2.75rem)`, small `clamp(.75rem, 1.2vw, 1.5rem)`, pill |

The recurring container is a large rounded media frame sitting inside the side padding, never full bleed. [R]

### 5.2 Typography [C][R]

| Role | Font | Treatment |
|---|---|---|
| Display | Inter Tight Black (900) | Uppercase, line height .84, tracking −.045em |
| Text | FK Grotesk Neue 300, 400, 500, 500 italic | Tracking −.02em |
| Labels | Text face, .78rem | Uppercase, tracking +.02em |

Display sizes are fluid, from `clamp(3.25rem, 9.9vw, 12rem)` down to `clamp(1.6rem, 2.4vw, 2.9rem)`. At 1440px, home section headings compute to 120px and About headings to 142.6px. Custom glyph fonts adjust commas and macrons so they survive the tight line height.

The contrast is extreme: very large black type against very small labels, with little in between.

### 5.3 Colour [C]

| Role | Value |
|---|---|
| Ink | `#0e0e0f` |
| Paper | `#ffffff` |
| Accent | `#1920b3` |
| Muted text | `#767676` |
| Surfaces | `#f4f4f3`, `#ececeb` |
| Hairline | ink at 16% |
| Rainbow stripe | Six colours, used as thin lines only |

The interface is nearly monochrome. Colour arrives through photography, video and stickers.

## 6. Interactions

Exact timings are in [ANIMATION_BLUEPRINT.md](ANIMATION_BLUEPRINT.md).

### 6.1 Preloader [R][C]
A large percentage counter sits where the headline will land, while stickers stamp themselves along a curved path. Progress is real (images, fonts and hero video) but cannot finish in under 3.2 seconds, and is forced after 9 seconds. Return visits in the same session get a 1.5 second version. The counter rolls out and the headline rolls into the same spot. Photography has its own short reveal.

### 6.2 Stickers [R][C]
- **Desktop:** moving the pointer stamps stickers along its path, one per 3.5% of stage width travelled. Ten stay on screen; the oldest shrinks away.
- **Touch:** each tap places one, with a "Tap to stick" hint.
- **On scroll:** stickers fly outward from the showreel tile.
- **Idle curtain:** leaving the tab fills the screen with stickers; moving the pointer, scrolling or pressing a key scatters them.
- **Accents:** single stickers sit beside headings across the site.

### 6.3 Cursor [R][C]
CSS cursors only: a black arrow, a pointing hand for links, and a blue play disc over video. Touch devices get none.

### 6.4 Navigation [R][C]
- Bar with logo, one-line description and four links. Hides after 10px of downward scroll once past 80px; returns after 10px upward.
- Services opens **on click, not hover**: a card listing four services with thumbnail and one-line description.
- Link hover draws an underline in the accent colour.
- The full-screen menu appears below 900px: two groups, email and social links. On phones it fades in over 220ms.
- A small "Follow" pill appears bottom left after most of a screen of scrolling.

### 6.5 Projects and filters [R][C]
- 12-column mosaic repeating an 11-card pattern: 7+5, 4+4+4, 5+7, 6+6, 4+8.
- Cards without video cycle through up to six stills.
- Hovering reveals a social-post overlay: handle, title, tags, View project. On touch the overlay is always visible.
- Choosing a filter fades out non-matches, then slides the remainder into place. The URL updates (`?service=drone`), so filtered views can be shared.

### 6.6 Page transitions [R][C]
- **Page cut (desktop):** the current page shrinks to an outlined card, slides left as the next slides in, then grows to fill. 1.2 seconds.
- **Interstitial:** occasionally a joke page passes between the two. 2.65 seconds in total.
- **Card to project:** the clicked card's video flies into the hero position of the project page while everything else fades. 750ms.
- **Phones and tablets:** page cut is replaced by a short fade; the card flight is kept.

### 6.7 Video [R][C]
- Muted loops for hero, cards, strips and footer.
- Films open by growing from the clicked element to full screen in 1.05 seconds, and shrink back on close. Escape closes.
- Minimal controls: close, play/pause, time, scrub line, sound.
- Showreel is self-hosted MP4. Project films use Vimeo with its own controls hidden.

### 6.8 Service pages [R][C]
The shared "We do" section pins a list on the left and a media frame on the right. Scrolling activates each item in turn, expands its description and swaps the media. A thin gradient line tracks progress. On touch it becomes a plain stacked list.

### 6.9 Footer [R][C]
Contact columns, then a four-word sign-off in display type. As the page ends, the two lines part and a video opens between them. "Back to top" scrolls up.

### 6.10 Reduced motion [R][C]
Handled throughout: the preloader is skipped, pins are removed, and transitions become instant.

## 7. Mobile and tablet

| Element | Desktop | Below 900px or touch |
|---|---|---|
| Hero | Pinned, tile grows | Not pinned; headline without inline tile; video follows below |
| Stickers | Pointer trail | Tap to place |
| Page change | Page cut | 180ms out, 280ms in |
| Navigation | Inline links | Full-screen menu |
| Home work, projects grid | Mosaic | Single column on phones; mixed one and two columns on tablet |
| Card overlay | On hover | Always on |
| "We do" | Sticky | Stacked |
| Awards | Fan | List with thumbnails |
| Contact | Split | Stacked |
| Video files | Landscape | Separate phone and square crops |
| Media height | Landscape frames | Tall portrait frames |

All [R]. The video page's X sequence remains pinned on touch, over a shorter distance. [C]

## 8. Technology

| Layer | Finding | Evidence |
|---|---|---|
| Framework | Nuxt 4.4.5, Vue 3.5.34, server-rendered HTML | [C] |
| Hosting | Vercel | [R] response headers |
| Animation | GSAP 3.15.0 with ScrollTrigger, SplitText and Flip in use; Web Animations API for page transitions | [C][R] |
| Smooth scroll | Lenis bundled, not started | [R][C] |
| Logo animation | lottie-web 5.13.0, loaded separately | [C] |
| CMS | Strapi, hosted on Render | [C] |
| Media storage | DigitalOcean Spaces CDN; some video from the site's own domain | [R] |
| Film hosting | Vimeo | [R] |
| Analytics | GA4, Google Ads; Vercel Analytics package present | [R][C] |
| Content updates | Publishing triggers a site rebuild | [S] |

## 9. Performance

Cold home page load at 1440×900, seven seconds after load, no scrolling. [R]

| Measure | Result |
|---|---|
| Images | 15.7MB |
| Video | 6.7MB |
| JavaScript | 657KB compressed |
| CSS | 64KB compressed |
| Fonts | 180KB |
| HTML | 569KB uncompressed |
| Largest Contentful Paint | 1.3s |
| Layout shift | under 0.001 |

**What it does well**
- Long-lived caching for hashed assets; fonts preloaded.
- Video loads only as it approaches the viewport and pauses when off screen or when the tab is hidden.
- Separate phone video files; data-saver preference respected for loops.
- Almost no layout shift despite heavy animation.

**What to avoid**
- Some CMS clips are raw `.mov` files; one is 23.4MB.
- Fifteen-plus megabytes of images before the first scroll.
- A library shipped but unused.
- A minimum 3.2 second wait, even on a fast connection.

## 10. What ZORX may and may not take

General interaction ideas and layout patterns can inform original work. Cuetone's specific expression should not be reused. This is design guidance, not legal advice.

| Use as inspiration | Do not reuse |
|---|---|
| Scroll-driven media frames | Code, copy, images, video, stickers, logo or logo-derived shapes |
| Object trail driven by the pointer | "Real Stories", "Stories with craft, clarity and bite" or close variants |
| Shared-element project transition | `#1920b3` with the rainbow stripe |
| One concept per service page | The X-over-BORING, brackets and reel-box concepts |
| Rolling headline reveals | The joke interstitials |
| Sticky service lists, filterable mosaic | Their client names, quotes or awards |

**Fonts.** FK Grotesk Neue is a commercial typeface and needs its own licence. Inter Tight is open source, but pairing it the same way would look derivative. ZORX recommendations are in [COMPONENT_ARCHITECTURE.md](COMPONENT_ARCHITECTURE.md).

**Captures.** The screenshots contain Cuetone's copyrighted work and identifiable people. Keep them internal: do not commit them to a public repository or deploy them.
