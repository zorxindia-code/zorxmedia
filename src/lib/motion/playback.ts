"use client";

import { useSyncExternalStore } from "react";

/**
 * Site-wide "pause moving pictures" setting (WCAG 2.2.2). Kept for this visit only: stored
 * for good, one accidental press left the showreel a still picture on every later visit.
 */
const KEY = "zx:paused";
const listeners = new Set<() => void>();
let paused: boolean | undefined;

export const playback = {
  get paused() {
    if (paused === undefined) {
      try {
        localStorage.removeItem(KEY); // frees anyone the old, permanent setting is still holding
        paused = sessionStorage.getItem(KEY) === "1";
      } catch {
        paused = false;
      }
    }
    return paused;
  },
  toggle() {
    paused = !playback.paused;
    try {
      sessionStorage.setItem(KEY, paused ? "1" : "0");
    } catch {}
    listeners.forEach((fn) => fn());
  },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => void listeners.delete(fn);
  },
};
export const usePaused = () => useSyncExternalStore(playback.subscribe, () => playback.paused, () => false);
