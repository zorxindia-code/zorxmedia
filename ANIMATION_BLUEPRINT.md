# Animation Blueprint

Part 1 records how the reference moves. Part 2 sets out the motion system ZORX should build. Evidence tags **[R]** runtime, **[C]** public code, **[S]** developer statement and **[A]** assumption are defined in [WEBSITE_ANALYSIS.md](WEBSITE_ANALYSIS.md).

Values in Part 1 are [C] unless tagged otherwise. `vh` in scroll distances means viewport heights.

---

# Part 1: Reference measurements

## 1.1 Core easing

| Use | Curve |
|---|---|
| Default UI ease | `cubic-bezier(.22, 1, .36, 1)` |
| Large moves in and out | `cubic-bezier(.77, 0, .18, 1)`; also `(.76, 0, .24, 1)` |
| Playful overshoot | `cubic-bezier(.34, 1.56, .64, 1)`; stickers use `(.34, 1.8, .5, 1)` |
| Text and entrances | GSAP `expo.out` |
| Block reveals | GSAP `power4.out` |
| Film open and close, grid reflow | GSAP `power4.inOut` |
| Scrubbed timelines | `none`, with easing applied inside the timeline |

CSS duration tokens: 300ms, 600ms, 1100ms.

## 1.2 Preloader (home)

| Step | Value |
|---|---|
| Progress source | Sticker images, fonts, hero video (video weighted ×3) |
| Minimum / forced end | 3200ms / 9000ms |
| Same-session return | 1500ms, `power1.inOut` |
| Scroll | Locked throughout |
| Digits out | up 110%, 0.5s `power3.in`, stagger 0.07 |
| First word in | from 110% below, 0.75s `expo.out`, stagger 0.07, starts at 0.32s |
| Second word in | 0.9s `expo.out`, stagger 0.045 |
| Video tile | scale 0 to 1, 1.1s `expo.out` |

Photography's reveal uses expanding circular masks: two steps of 0.75s `power2.out`, then 0.9s `power2.inOut`.

## 1.3 Header entrance

| Element | Motion |
|---|---|
| Logo | Clip from left, 1.2s `expo.inOut` |
| Description words | Rise, 1.2s `expo.out`, stagger 0.06, delay 0.25s |
| Links | Per letter, 1.1s `expo.out`, stagger 0.035, from 0.6s |

It waits until the hero releases it, with a 12 second fallback.

## 1.4 Stickers

| Property | Value |
|---|---|
| Spawn distance | 3.5% of stage width |
| Maximum visible | 10 |
| Width | 19 to 22% of stage, adjusted by aspect ratio; 40 to 46% on small screens |
| Rotation | random, ±18° |
| In | scale .2 to 1, rotate from −30° offset, fade, 550ms overshoot |
| Out | scale to .6, fade, 450ms |
| Shadow | `0 6px 14px`, ink at 18% [R] |
| Scroll exit | Radial, distance-delayed, up to 1.2 screen diagonals |

**Idle curtain.** Appears when the tab is hidden and arms 350ms after return. On input, each sticker swells to 1.1 over 0.12s, then flies outward over 0.75 to 1.0s `power3.in`, spinning up to 270° either way. Delay grows with distance from the pointer.

## 1.5 Home hero scroll

Pinned for 2.3vh, `scrub: 0.8`, desktop only.

| Timeline | Event |
|---|---|
| 0 to .40 | Tile grows from headline gap to full frame; words pushed outward, letters fall |
| 0 to .42 | Stickers scatter |
| .40 to .52 | Frame holds |
| .52 to .90 | Frame narrows to a portrait slot |
| .72 | Intro text fades up |
| .80 | Side note fades up |
| .84 | Two stickers pop in, `back.out(2.2)` |

Positions are measured from real layout elements and re-measured on resize, so nothing is hard-coded.

## 1.6 Other scroll sequences

| Section | Trigger | Scrub | Motion |
|---|---|---|---|
| Brand mark bridge (home) | pin 1vh | true | Clip grows out of mark to full frame |
| Video: X sequence | pin about 4.95vh [R] | 0.6 | Stamp, cross, word exit, card ring, sticker, copy |
| Drone: brackets | pin 2.2vh | 0.8 | Brackets open, text leaves, film grows |
| Social: reel box | pin 1.1vh × (reels − 1) | 0.9 | −90° Y rotation per reel, headline rolls in step |
| Social: formats | pin 2.6vh | 0.8 | Frame steps through aspect ratios |
| "We do" list | sticky, about 3.5vh total [R] | none | Active index from progress; slides change every 1.1s |
| Process steps | top 85% to bottom 45% | true | Steps fill in order |
| Footer reveal | last stretch of page | true | Lines part, video unclips |
| Footer stripe | top 95% to top 60% | 0.4 | Line draws |

## 1.7 Scroll reveals

| Pattern | Motion | Trigger |
|---|---|---|
| Letter roll | 150% rise behind mask, 1.1s `expo.out`, stagger .03 per letter, capped at .8s total | top 88%, once |
| Rise | 32px and fade, 1.1s `power4.out` | top 88%, once |
| Stagger | As rise, 0.07 between children | top 88%, once |
| Mask | Clip from top plus .3em, 1.1s `power4.out` | top 88%, once |
| Sticker accent | `back.out(2)` to `(2.2)`, .55 to .9s | top 70 to 85% |

Elements already on screen at load are left alone.

## 1.8 Navigation

| Motion | Value |
|---|---|
| Hide | 0.5s `cubic-bezier(.7, 0, .84, 0)` |
| Show | 0.85s `cubic-bezier(.16, 1, .3, 1)` |
| Thresholds | active past 80px; 10px change of direction |
| Services card | opacity .25s; transform .35s `cubic-bezier(.22, 1, .36, 1)` [R] |
| Phone menu | 220ms in, 260ms out |

## 1.9 Projects

| Motion | Value |
|---|---|
| Cards on load | from 45% of viewport height below, 1.3s `expo.out`, stagger .05 |
| Filter out | fade, scale .97, 12px down, .3s `power2.in` |
| Filter reflow | Flip, .75s `power4.inOut` |
| Filter in | 30px rise, .6s `power3.out`, delay .25s |
| Still rotation | changes every 2.6s, offset per card; .9s crossfade |
| Overlay on hover | fade, children rise .9rem over .55s |

## 1.10 Page transitions

**Page cut** (desktop, 1200ms, confirmed [R])

| Progress | Outgoing | Incoming |
|---|---|---|
| 0 to .30 | Scale 1 to .79, ease `(.65, 0, .35, 1)` | Off screen right, scale .735 |
| .30 to .72 | Slides out left, ease `(.7, 0, .25, 1)` | Slides to centre, scale to .776 |
| .72 to 1 | Gone | Scales to 1 |

Details that make it work:
- The outgoing page is a cloned, frozen copy, held at its scroll position.
- The GSAP global timeline is paused for about 560ms, so the new page's entrance is not wasted off screen.
- Scroll input is blocked during the move, with a timed failsafe.
- A 1.3px ink outline defines the cards.

**Interstitial.** Adds one extra slide plus a 950ms hold: 2654ms total [R]. Shown on the first page change, then after a gap of three or four.

**Card to project.** 750ms `cubic-bezier(.76, 0, .24, 1)`. The route changes at 65%. The flying clip stays until the new hero is ready, then blurs out over 520ms.

**Touch or under 900px.** Fade out 180ms `ease-in`, fade in 280ms `ease-out`. Confirmed by capture [R].

## 1.11 Film player

| Motion | Value |
|---|---|
| Open | Grows from trigger rectangle, 1.05s `power4.inOut` |
| Close | 0.945s, same ease |
| Variants | Wipe from below; grow from pill button |
| Focus | Moves to Close on open, returns to trigger on close |

## 1.12 Micro-interactions

| Element | Motion |
|---|---|
| Magnetic elements | Follow .4s `power2.out`; release .6s `elastic.out(1, .5)` |
| Home service row hover | Type fills with video; corner marks frame the word [R] |
| FAQ | Height animation; plus becomes minus [R] |
| Closing strip | Thumbnails swell near centre as they travel [R] |
| Quotes | Auto-advance with progress line (3.25s hold passed on home) |
| About credits | Name rolls per letter: 1s `expo.out`, stagger .035; exit .38s `expo.in` |

---

# Part 2: ZORX motion system

Everything below is a recommendation.

## 2.1 Principles

1. **One signature per page.** Everything else stays quiet.
2. **Motion explains.** Each move should show where something came from or went.
3. **Fast to content.** Nobody waits for decoration.
4. **Touch is designed, not reduced.**
5. **Reduced motion is a complete version of the site.**

## 2.2 Tokens

| Token | Value | Use |
|---|---|---|
| `dur.fast` | 0.25s | Hover, toggles |
| `dur.base` | 0.6s | Reveals, menu |
| `dur.slow` | 1.0s | Headlines, film player |
| `ease.out` | `expo.out` | Entrances |
| `ease.inOut` | `power4.inOut` | Shared-element moves |
| `ease.snap` | `back.out(1.7)` | Trail objects only |
| `scrub` | `true` with Lenis, `0.6` without | Pinned scenes |

## 2.3 Lenis: decide with a test

The reference achieves its feel without smooth scroll. Combining Lenis with numeric scrub smooths the same movement twice, and can feel laggy.

- Run Lenis on fine-pointer devices only, starting at `lerp: 0.1`.
- Drive it from GSAP's ticker and update ScrollTrigger on its scroll event.
- Use `scrub: true` wherever Lenis is active.
- Never run it on touch or with reduced motion.
- Keep it behind a single switch. Compare both versions in Phase 1 and drop Lenis if it does not clearly win.

## 2.4 Signature moments

Names and ideas are starting points for ZORX's creative direction.

| Moment | Mechanic | ZORX expression |
|---|---|---|
| **Home: "The Cut Table"** | Pointer leaves a trail of objects | Film frames, contact-sheet crops, type specimens and interface fragments from ZORX's own work, rather than die-cut stickers |
| **Home scroll** | Media frame grows and reshapes | The frame moves through the formats ZORX delivers: 16:9, 1:1, 9:16 |
| **Page change** | Both pages briefly visible | A splice: the old page is cut along a line and the halves part. Structurally different from shrinking cards |
| **Project open** | Shared element | Card media travels to the hero position |
| **Service pages** | One concept each | To be developed per service once the service list is confirmed |
| **Footer** | Closing reveal | Logo-led, using an original ZORX mark |

Leave out the idle-tab curtain and joke interstitials. They are Cuetone's most recognisable gags.

## 2.5 Specifications

**Preloader**
- Show only if critical assets are not ready within 300ms.
- No minimum duration; hard stop at 2.5s; once per session.
- Server-rendered headline stays in the HTML so it is available to search engines and assistive technology.

**Object trail**
- Spawn by distance travelled, about 5% of stage width. Maximum 8.
- Reuse a fixed pool of elements.
- In: 0.45s `ease.snap`. Out: 0.35s.
- Touch: tap to place. Keyboard: decorative, hidden from assistive technology.

**Pinned scenes**
- At most two per page, each 2.5vh or shorter.
- Desktop only through `gsap.matchMedia`; natural flow otherwise.
- Measure start and end states from layout, and re-measure on refresh.

**Headline reveal**
- SplitText with masks, by line for long copy and by letter for one to three words.
- Wait for fonts, split on resize, keep the accessible label intact.

**Filters**
- Flip, 0.6s `ease.inOut`. State in the URL. Announce the result count.

**Page transition**
- 0.9s maximum. Intercept only plain left clicks on internal links.
- Preserve back/forward behaviour and scroll position; move focus to the new page heading.
- Touch: 200ms fade.
- Failsafe: if anything fails, navigate normally.

**Film player**
- 0.8s from trigger and back. Sound only after a user action.
- Focus trapped, Escape closes, focus returned.

## 2.6 Reduced motion

| Feature | Replacement |
|---|---|
| Preloader, trail, page splice | Removed |
| Pinned scenes | Final state in normal flow |
| Text reveals | Visible immediately |
| Project open, film player | 150ms fade |
| Autoplay loops | Poster image with a play button |

## 2.7 Performance rules

- Animate `transform`, `opacity` and, sparingly, `clip-path`. No layout properties per frame.
- No more than three videos playing at once on desktop, one on phones.
- Register every animation in a GSAP context and clean up on route change.
- Pause loops when off screen or when the tab is hidden.
- Test on a mid-range Android phone, not only a desktop.
