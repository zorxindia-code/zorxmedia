"use client";

import type { RefObject } from "react";
import { transition } from "../transition/engine";
import { isReduced } from "./env";
import { useGSAP } from "./gsap";

type Tools = {
  /** Register work for later that is still cleaned up with the component. */
  entered: (fn: () => void) => void;
  landed: (fn: () => void) => void;
  onCleanup: (fn: () => void) => void;
};

/**
 * The only way components should create GSAP work. Everything made inside is
 * reverted on unmount. Does nothing under prefers-reduced-motion: markup must
 * therefore be complete and visible without it.
 */
export function useMotion(setup: (root: HTMLElement, tools: Tools) => void, scope: RefObject<HTMLElement | null>, dependencies: unknown[] = []) {
  useGSAP(
    (_ctx, contextSafe) => {
      if (!scope.current || isReduced() || !contextSafe) return;
      const undo: (() => void)[] = [];
      setup(scope.current, {
        entered: (fn) => void undo.push(transition.whenEntered(contextSafe(fn) as () => void)),
        landed: (fn) => void undo.push(transition.whenLanded(contextSafe(fn) as () => void)),
        onCleanup: (fn) => void undo.push(fn),
      });
      return () => undo.forEach((fn) => fn());
    },
    { scope, dependencies, revertOnUpdate: true },
  );
}

/** Where an element will sit in the viewport once the incoming page opens. */
export const openingTop = (el: Element) => el.getBoundingClientRect().top + window.scrollY - transition.incomingY;
