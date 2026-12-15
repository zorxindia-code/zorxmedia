"use client";

import { useSyncExternalStore } from "react";

/** Site-wide "pause moving pictures" setting (WCAG 2.2.2). Remembered per visitor. */
const KEY = "zx:paused";
const listeners = new Set<() => void>();
let paused: boolean | undefined;

export const playback = {
  get paused() {
    if (paused === undefined) {
      try {
        paused = localStorage.getItem(KEY) === "1";
      } catch {
        paused = false;
      }
    }
    return paused;
  },
  toggle() {
    paused = !playback.paused;
    try {
      localStorage.setItem(KEY, paused ? "1" : "0");
    } catch {}
    listeners.forEach((fn) => fn());
  },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => void listeners.delete(fn);
  },
};
export const usePaused = () => useSyncExternalStore(playback.subscribe, () => playback.paused, () => false);
