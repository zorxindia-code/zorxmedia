"use client";

import { useFilm, type Film } from "@/providers/MediaProvider";

/** Sits inside a positioned frame and opens the film from that frame. */
export function PlayReel({ film, label = "Play film" }: { film: Film; label?: string }) {
  const open = useFilm();
  return (
    <button type="button" className="zx-playpill" data-cursor="play" onClick={(e) => open(film, e.currentTarget.closest<HTMLElement>("[data-film-frame]") ?? e.currentTarget)}>
      <span aria-hidden>▶</span> {label}
    </button>
  );
}
