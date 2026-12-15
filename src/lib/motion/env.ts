"use client";

import { useCallback, useSyncExternalStore } from "react";
import { media } from "./tokens";

export const matches = (query: string) => typeof window !== "undefined" && window.matchMedia(query).matches;
export const isReduced = () => matches(media.reduced);

export function useMedia(query: string, server = false) {
  const subscribe = useCallback(
    (notify: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => server);
}
