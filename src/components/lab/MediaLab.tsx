"use client";

import { LoopVideo } from "@/components/media/LoopVideo";
import { film, loop, still } from "@/lib/content/placeholders";
import { useFilm } from "@/providers/MediaProvider";

export function FilmTrigger({ small }: { small?: boolean }) {
  const open = useFilm();
  if (small)
    return (
      <button type="button" className="zx-button" data-cursor="play" onClick={(e) => open(film, e.currentTarget)}>
        Play film
      </button>
    );
  return (
    <button type="button" className="zx-film-trigger" data-cursor="play" aria-label="Play placeholder film" onClick={(e) => open(film, e.currentTarget)}>
      <LoopVideo {...loop("lens")} className="size-full object-cover" />
      <span aria-hidden className="zx-play" />
    </button>
  );
}

const rows = [
  { name: "Service A", art: "fold" },
  { name: "Service B", art: "tide" },
  { name: "Service C", art: "stack" },
] as const;

/** Pointer devices fill the type with media. Touch gets a visible thumbnail. */
export function PreviewRows() {
  return (
    <ul className="zx-rows">
      {rows.map((r) => (
        <li key={r.name}>
          <button type="button" data-hover-root className="zx-row" style={{ "--art": `url(${still(r.art)})` } as React.CSSProperties}>
            <span className="zx-row__text">{r.name}</span>
            <span className="zx-row__thumb">
              <LoopVideo {...loop(r.art)} when="hover" className="size-full object-cover" />
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
