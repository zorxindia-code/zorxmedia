/**
 * Motion tokens. Values follow the verified reference measurements in
 * ANIMATION_BLUEPRINT.md, Part 1. Change them here, not in components.
 */
export const dur = {
  fast: 0.3,
  base: 0.6,
  slow: 1.1,
  film: 1.05,
} as const;

export const ease = {
  out: "expo.out",
  block: "power4.out",
  inOut: "power4.inOut",
  pop: "back.out(2.2)",
  /** CSS/WAAPI curves */
  cssOut: "cubic-bezier(.22, 1, .36, 1)",
  cssSnap: "cubic-bezier(.34, 1.8, .5, 1)",
  cssInOut: "cubic-bezier(.77, 0, .18, 1)",
} as const;

/** Reveal elements once their top edge passes this line. */
export const REVEAL_AT = 0.88;

/** Catch-up time for scrubbed scenes on native scroll, in seconds. */
export const SCRUB = 0.8;

export const media = {
  scene: "(min-width: 900px) and (prefers-reduced-motion: no-preference)",
  light: "(max-width: 899px), (pointer: coarse)",
  hover: "(hover: hover) and (pointer: fine)",
  reduced: "(prefers-reduced-motion: reduce)",
} as const;
