# Implementation Roadmap

Status: **analysis complete, implementation not started.**

Phases are ordered by risk and dependency. Each has an exit test that must pass before the next begins. No calendar dates are given: the pace depends mostly on brand decisions, footage and client approvals, which are not yet known.

Related: [WEBSITE_ANALYSIS.md](WEBSITE_ANALYSIS.md), [ANIMATION_BLUEPRINT.md](ANIMATION_BLUEPRINT.md), [COMPONENT_ARCHITECTURE.md](COMPONENT_ARCHITECTURE.md)

## Inputs needed from ZORX

| # | Input | Blocks | Default if undecided |
|---|---|---|---|
| 1 | Logo files and brand colours | Phase 2 | Text wordmark, neutral palette |
| 2 | Service list | Phases 2, 5 | None; must be supplied |
| 3 | Six to ten projects with usage rights | Phase 4 | Build with marked placeholders |
| 4 | Showreel and loop footage | Phase 3 | Build with stills |
| 5 | Font approval | Phase 2 | Archivo and Instrument Sans |
| 6 | Who updates content, and how often | Phase 4 | Local typed files |
| 7 | Contact form or direct details only | Phase 5 | Direct details |
| 8 | Domain, analytics and privacy requirements | Phase 7 | Vercel preview URL |

**Footage and project material are likely to be the slowest part.** The reference relies on a deep archive of original photos and video. Start gathering now, alongside Phase 1.

## Phase 0: Creative direction

- Write ZORX's one-line positioning and tone of voice.
- Choose type, colour and the visual language of the trail objects.
- Define one concept per service.
- Design home, project index, project detail and one service page, each at desktop and phone.

**Exit test:** the designs are approved, and placed beside the reference they read as a different brand.

## Phase 1: Foundations and risk tests

- Set up Next.js, TypeScript, Tailwind, linting, tests and Vercel previews.
- Add tokens, fonts, GSAP setup and reduced-motion handling.
- Run three prototypes:

| Prototype | Question | Decision |
|---|---|---|
| Page transition | Can View Transitions deliver the splice and the project flight in Chrome, Safari and Firefox? | Option A or B |
| Scroll feel | Is Lenis better than native scroll with scrub? | Keep or remove |
| Pinned hero | Does it hold up on a mid-range laptop and survive resize? | Keep or simplify |

**Exit test:** all three decisions recorded; prototypes run on real phones.

## Phase 2: Shell and design system

- Header, services menu, mobile menu, footer.
- Buttons, pills, headings, frames, accordion.
- Reveal and split-heading components.
- Page transition in its chosen form.

**Exit test:** the full site can be navigated by keyboard, touch and with reduced motion, using placeholder pages.

## Phase 3: Media system and home

- `LoopVideo`, `FilmPlayer`, transcoding settings and poster generation.
- Home hero, object trail and scroll scene.
- Services index, selected work, quotes, recognition, closing section.

**Exit test:** home meets the transfer, JavaScript and LCP targets on a mid-range phone.

## Phase 4: Work

- Content schemas and data layer.
- Project grid, filters and URL state.
- Project detail with content blocks and related work.
- Card-to-project transition.

**Exit test:** direct links, refresh, back and forward all behave correctly, including filtered views.

## Phase 5: Services, About and Contact

- Shared service sections.
- One original hero per service, built one at a time.
- About and Contact.

**Exit test:** each service page has its own idea, and none repeats a Cuetone concept.

## Phase 6: Touch and refinement

- Tune phone and tablet layouts on real devices.
- Review timing across the whole site in one pass.
- Remove any animation that does not earn its place.

**Exit test:** someone new to the site can find a project and a contact route on a phone without help.

## Phase 7: Quality and launch

- Browsers: current Chrome, Safari, Firefox, Edge; iOS Safari; Android Chrome.
- Accessibility audit, including a screen reader.
- Performance budgets enforced in CI.
- SEO, share images, redirects, 404, privacy page, analytics.
- Originality check: no Cuetone code, copy, assets or distinctive concepts.
- Rights check: fonts, footage, music, client logos, quotes, people pictured.

**Exit test:** no open critical issues, and every target in the architecture document is met or explicitly waived.

## Priorities if scope must shrink

| Keep | Simplify | Drop first |
|---|---|---|
| Strong typography and media frames | Object trail to a static composition | Preloader |
| Project flight | Page splice to a fade | Magnetic hover |
| Film player | Pinned scenes to one per site | Lenis |
| Filters | Service heroes to two | Custom cursors |

## Risks

| Risk | Likelihood | Response |
|---|---|---|
| Too little original footage | High | Start gathering now; design layouts that work with stills |
| Result looks like a Cuetone copy | Medium | Phase 0 and Phase 7 originality checks |
| Page transitions are fragile in App Router | Medium | Phase 1 prototype; plain navigation as fallback |
| Video weight and bandwidth cost | Medium | Transcoding, budgets, media hosted off Vercel |
| Pinned scenes break on resize or iOS | Medium | Desktop only, short, re-measured |
| Missing rights for client work | Medium | Approval field on every quote and project |

Likelihood ratings are judgements, not measurements.

## Next step

Answer inputs 1 to 4. Phase 1 prototypes can begin without them, since they use placeholders.
