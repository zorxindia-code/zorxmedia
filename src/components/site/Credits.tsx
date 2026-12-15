"use client";

import { Sticker } from "@/components/site/Sticker";
import type { StickerName } from "@/lib/content/site";
import { useCycle } from "./Cycle";

const roles: { word: string; sticker: StickerName }[] = [
  { word: "Direct", sticker: "cameraman" },
  { word: "Shoot", sticker: "camera" },
  { word: "Fly", sticker: "drone" },
  { word: "Move", sticker: "skater" },
  { word: "Listen", sticker: "player" },
  { word: "Frame", sticker: "rangefinder" },
];

/** Opening-credits stage: one verb and one sticker at a time. */
export function Credits() {
  const at = useCycle(roles.length, 1900);
  return (
    <div className="zx-credits" aria-hidden>
      {roles.map((r, i) => (
        <div key={r.word} data-on={i === at ? "" : undefined}>
          <span className="zx-credits__word">{r.word}</span>
          <Sticker name={r.sticker} />
        </div>
      ))}
    </div>
  );
}
