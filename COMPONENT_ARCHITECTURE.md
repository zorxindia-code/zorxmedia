# Component Architecture

Proposed structure for the ZORX MEDIA site. Nothing here has been built. Findings about the reference are in [WEBSITE_ANALYSIS.md](WEBSITE_ANALYSIS.md); motion values are in [ANIMATION_BLUEPRINT.md](ANIMATION_BLUEPRINT.md).

## 1. Stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js App Router, TypeScript strict | Use the stable release current at kickoff |
| Styling | Tailwind CSS | Tokens as CSS variables |
| Animation | GSAP: ScrollTrigger, SplitText, Flip, `@gsap/react` | All free, including commercial use; confirm current licence terms |
| Scroll | Lenis | Fine pointers only, behind a switch |
| Hosting | Vercel | |
| Content | Typed local files first | Behind a data layer so a CMS can replace them |
| Short loops | Object storage with a CDN, such as Cloudflare R2 | Keeps video traffic off Vercel |
| Long films | Mux or Vimeo | Adaptive streaming |

No global state library, WebGL or Lottie is needed for this scope.

## 2. Principles

1. **Server first.** Pages and sections are server components. Client components are small and sit at the edges.
2. **Content works without JavaScript.** Animation starts from a complete, visible page.
3. **One owner per concern.** One scroll controller, one transition controller, one video controller.
4. **Shared skeleton, unique openings.** Service pages share sections but each has its own hero.

## 3. Folder structure

```
src/
  app/
    layout.tsx                 fonts, metadata, providers, header, footer
    page.tsx                   home
    work/page.tsx              project index
    work/[slug]/page.tsx       project detail
    services/[slug]/page.tsx   service pages
    about/page.tsx
    contact/page.tsx
    not-found.tsx
    sitemap.ts  robots.ts
  components/
    layout/      Header, ServicesMenu, MobileMenu, Footer, SkipLink
    ui/          Button, Pill, Heading, Label, Accordion, Frame
    media/       ResponsiveImage, LoopVideo, FilmPlayer
    motion/      Reveal, SplitHeading, PinnedScene, Magnetic, ObjectTrail
    work/        WorkGrid, WorkCard, WorkFilters, RelatedWork
    project/     ProjectHero, BlockRenderer, blocks/
    services/    ServiceList, ProcessSteps, LeadProfile, Faq, heroes/
    home/        HomeHero, ServicesIndex, SelectedWork, Quotes, Recognition
  providers/     MotionProvider, TransitionProvider, MediaProvider
  lib/
    content/     queries, schemas, types
    motion/      gsap setup, tokens, media queries
    media/       source selection, posters
  content/       projects/, services/, team/, quotes/, settings
  styles/        tokens.css, globals.css
```

## 4. Providers

| Provider | Owns | Exposes |
|---|---|---|
| `MotionProvider` | GSAP registration, Lenis lifecycle, reduced-motion and pointer state | `lockScroll`, `scrollTo`, `isReduced` |
| `TransitionProvider` | Link interception, page splice, project media flight, focus and scroll restoration | `navigate`, `registerSharedMedia` |
| `MediaProvider` | Limit on playing videos, the single film player | `openFilm`, `closeFilm` |

Order: `MotionProvider` > `MediaProvider` > `TransitionProvider` > page.

### Page transitions: the main technical risk

App Router unmounts the old page as the new one renders, so exit animations are not built in.

| Option | For | Against |
|---|---|---|
| **A. Browser View Transitions API** | Browser captures both pages; little code; plain navigation as fallback | Outgoing video freezes; page is unresponsive while the new one is awaited; needs cross-browser testing |
| **B. Clone the outgoing page** | Full control; the reference proves it works | Many edge cases: duplicate ids, video frames, fixed elements, scroll offsets |

**Recommendation:** prototype A first. Move to B only if A cannot deliver the splice or the project flight. Settle this in Phase 1, before building pages.

## 5. Key components

| Component | Type | Responsibility |
|---|---|---|
| `Header` | Client | Hide and show on scroll; services menu on click; focus handling |
| `MobileMenu` | Client | Dialog, focus trap, scroll lock |
| `HomeHero` | Client inside server section | Headline from the server; trail and scene enhance it |
| `ObjectTrail` | Client | Pooled decorative elements; pointer or tap |
| `PinnedScene` | Client | Wrapper for pin, scrub, media query and cleanup |
| `SplitHeading` | Client | Accessible split-text reveal |
| `Reveal` | Client | `rise`, `mask`, `stagger` |
| `WorkGrid` | Client | Receives all cards from the server; Flip filtering; URL state |
| `WorkCard` | Server with client media | Link, title, tags, registered shared media |
| `LoopVideo` | Client | Lazy source, poster, pause rules, phone source |
| `FilmPlayer` | Client | One instance; opens from any trigger |
| `ServiceList` | Client | Sticky list on desktop, stacked on touch |
| `BlockRenderer` | Server | Maps project content blocks to components |

### Interfaces to agree early

```ts
type LoopVideoProps = {
  desktop: VideoSource;
  phone?: VideoSource;
  poster: ImageAsset;
  priority?: boolean;
};

type OpenFilm = (film: Film, trigger: HTMLElement) => void;

type PinnedSceneProps = {
  length: number;                        // viewport heights, max 2.5
  build: (tl: gsap.core.Timeline) => void;
  fallback?: "flow" | "final";
};
```

## 6. Content model

| Type | Fields |
|---|---|
| **Project** | slug, title, client, year, services[], summary, cover image, card loop, phone loop, film, blocks[], credits[], related[], SEO, published |
| **Service** | slug, name, summary, hero key, offerings[], process steps[], lead, FAQ[], SEO |
| **Person** | name, role, portrait, bio |
| **Quote** | text, person, role, company, project, approval confirmed |
| **Recognition** | title, issuer, year, project |
| **Settings** | email, phone, address, social links, showreel |

Project blocks: text, image, image pair, gallery, video, quote, results.

Validate content at build time, so a missing poster or alt text fails the build rather than the page.

## 7. Design tokens

Proposals to react to, pending ZORX's brand direction.

### Typography

| Role | Proposal | Licence |
|---|---|---|
| Display | Archivo, expanded width, 800 to 900 | SIL Open Font License |
| Text | Instrument Sans, 400 to 600 | SIL Open Font License |

A wide display face gives ZORX a silhouette distinct from Cuetone's tight, condensed setting. Self-host through `next/font` and keep licence files in the repository. If ZORX owns a commercial brand font, confirm it covers web use.

### Colour

| Token | Proposal |
|---|---|
| `ink` | `#111210` |
| `paper` | `#F3F2ED` |
| `accent` | One brand colour, to be supplied. Avoid blue near `#1920b3` |
| `muted` | Must reach 4.5:1 contrast on `paper` |

### Scale

| Token | Proposal |
|---|---|
| Display sizes | `clamp(3rem, 9vw, 11rem)`, `clamp(2.25rem, 6vw, 7rem)`, `clamp(1.75rem, 3.5vw, 4rem)` |
| Body | `clamp(1rem, 1.05vw, 1.2rem)` |
| Grid | 12 columns; 4 on phones |
| Breakpoints | 640, 900, 1280, 1920 |
| Radius | One decisive value; choose with the brand |

## 8. Media pipeline

| Asset | Format | Budget |
|---|---|---|
| Images | AVIF or WebP, responsive sizes | 250KB each at display size |
| Hero loop | MP4 (H.264), optional WebM | 2.5MB desktop, 1MB phone |
| Card loop | 4 to 6 seconds, silent | 800KB desktop, 400KB phone |
| Trail objects | WebP with transparency | 25KB each, 12 at most |
| Films | Adaptive stream | Loaded on play |

Uploads must be transcoded before they reach the site. The reference serves at least one 23.4MB raw `.mov` as a loop, which is exactly what this step prevents.

## 9. Performance targets

| Measure | Target | Reference home |
|---|---|---|
| Transfer before scroll | under 3MB | about 23MB |
| JavaScript, compressed | under 250KB | 657KB |
| LCP, mid-range phone | under 2.5s | not measured |
| INP | under 200ms | not measured |
| CLS | under 0.05 | under 0.001 |

## 10. Accessibility

- Target WCAG 2.2 AA.
- Visible focus everywhere; skip link; logical heading order.
- Split headings keep one readable label.
- Every autoplay loop longer than five seconds can be paused.
- Films have captions.
- Filters announce results; menus and player trap and restore focus.
- Hover content is also available by focus and touch.

## 11. SEO and measurement

- Static generation for all content pages, with per-page metadata and share images.
- Structured data: Organization, CreativeWork, VideoObject, BreadcrumbList.
- Track: film plays, filter use, contact clicks. Load analytics with consent where required.
