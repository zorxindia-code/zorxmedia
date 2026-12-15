"use client";

import { useEffect, useState } from "react";
import { isReduced } from "@/lib/motion/env";
import { usePaused } from "@/lib/motion/playback";

/** Steps through a list; stops with the site-wide pause control. */
export function useCycle(length: number, ms: number) {
  const [at, setAt] = useState(0);
  const paused = usePaused();
  useEffect(() => {
    if (paused || isReduced()) return;
    const id = setInterval(() => !document.hidden && setAt((n) => (n + 1) % length), ms);
    return () => clearInterval(id);
  }, [length, ms, paused]);
  return at;
}

export function CycleWord({ words }: { words: string[] }) {
  const at = useCycle(words.length, 2200);
  return (
    <span className="zx-cycle" aria-hidden>
      {words.map((w, i) => (
        <span key={w} data-on={i === at ? "" : undefined} data-past={i === (at + words.length - 1) % words.length ? "" : undefined}>
          {w}
        </span>
      ))}
    </span>
  );
}
