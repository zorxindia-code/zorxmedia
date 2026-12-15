"use client";

import { usePathname } from "next/navigation";
import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { gsap } from "@/lib/motion/gsap";
import { isReduced } from "@/lib/motion/env";
import { lerpRect, placeRect, rectOf, type Rect } from "@/lib/motion/rect";
import { scroll } from "@/lib/motion/scroll";
import { dur, ease } from "@/lib/motion/tokens";

export type Film = { src: string; poster: string; title: string; ratio: number };
/** The film grows out of `origin` (a part of the trigger showing the same picture), or the trigger itself. */
type OpenFilm = (film: Film, trigger: HTMLElement, origin?: HTMLElement | null) => void;
const FilmContext = createContext<OpenFilm>(() => {});
export const useFilm = () => use(FilmContext);

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/**
 * One film player for the whole site. It is a native modal <dialog>, so focus
 * trapping, Escape and inert background come from the browser.
 */
export function MediaProvider({ children }: { children: ReactNode }) {
  const [film, setFilm] = useState<Film | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLInputElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const origin = useRef<HTMLElement | null>(null);
  const unlock = useRef<() => void>(undefined);
  const state = useRef({ t: 0 });
  const pathname = usePathname();

  const render = useCallback(() => {
    const el = frame.current;
    const from = origin.current;
    if (!el || !from) return;
    const full: Rect = { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
    const start = rectOf(from);
    const radius = parseFloat(getComputedStyle(from).borderTopLeftRadius) || 0;
    const { t } = state.current;
    placeRect(el, full, lerpRect(start, full, t), Math.min(radius, start.h / 2) * (1 - t));
    dialog.current?.style.setProperty("--film", String(t));
  }, []);

  const move = useCallback(
    (to: 0 | 1, done?: () => void) => {
      gsap.killTweensOf(state.current);
      gsap.to(state.current, {
        t: to,
        duration: isReduced() ? 0 : to ? dur.film : dur.film * 0.9,
        ease: ease.inOut,
        onUpdate: render,
        onComplete: done,
      });
    },
    [render],
  );

  const shut = useCallback(() => {
    const el = dialog.current;
    gsap.killTweensOf(state.current);
    state.current.t = 0;
    video.current?.pause();
    // Show the trigger first: close() returns focus to it, which needs it visible.
    if (trigger.current) trigger.current.style.visibility = "";
    if (el?.open) {
      el.close();
      // Safari does not focus a button on click, so close() may have nowhere to return.
      trigger.current?.focus({ preventScroll: true });
    }
    unlock.current?.();
    setFilm(null);
  }, []);

  const close = useCallback(() => {
    if (!dialog.current?.open) return;
    delete dialog.current.dataset.ready;
    move(0, shut);
  }, [move, shut]);

  const open = useCallback<OpenFilm>((next, from, part) => {
    trigger.current = from;
    origin.current = part ?? from;
    setMuted(false);
    setFilm(next);
  }, []);

  useEffect(() => {
    const el = dialog.current;
    if (!film || !el || el.open) return;
    el.showModal();
    unlock.current = scroll.lock();
    state.current.t = 0;
    render();
    if (origin.current === trigger.current) trigger.current!.style.visibility = "hidden";
    // Opened from a click, so sound is allowed; fall back to muted if refused.
    const v = video.current!;
    v.play().catch(() => {
      setMuted(true);
      v.muted = true;
      v.play().catch(() => {});
    });
    move(1, () => {
      el.dataset.ready = "";
    });
    const onResize = () => render();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [film, move, render]);

  // Going back while a film is open must not leave the dialog behind.
  useEffect(() => shut, [pathname, shut]);

  const toggle = () => (video.current?.paused ? video.current.play() : video.current?.pause());

  return (
    <FilmContext value={open}>
      {children}
      <dialog
        ref={dialog}
        className="zx-film"
        aria-label={film?.title ?? "Film"}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {film && (
          <>
            <div ref={frame} className="zx-film__frame" style={{ aspectRatio: film.ratio, width: `min(100vw, ${film.ratio * 100}dvh)` }}>
              <video
                ref={video}
                src={film.src}
                poster={film.poster}
                muted={muted}
                playsInline
                onClick={toggle}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onTimeUpdate={(e) => {
                  const v = e.currentTarget;
                  if (bar.current && v.duration) bar.current.value = String((v.currentTime / v.duration) * 1000);
                  if (time.current) time.current.textContent = `${clock(v.currentTime)} / ${clock(v.duration || 0)}`;
                }}
              />
            </div>
            <div className="zx-film__bar zx-film__bar--top">
              <span>{film.title}</span>
              <button type="button" autoFocus onClick={close}>
                Close
              </button>
            </div>
            <div className="zx-film__bar zx-film__bar--bottom">
              <button type="button" onClick={toggle}>
                {playing ? "Pause" : "Play"}
              </button>
              <span ref={time}>0:00</span>
              <input
                ref={bar}
                type="range"
                min={0}
                max={1000}
                defaultValue={0}
                aria-label="Seek"
                onInput={(e) => {
                  const v = video.current;
                  if (v?.duration) v.currentTime = (Number(e.currentTarget.value) / 1000) * v.duration;
                }}
              />
              <button type="button" aria-pressed={muted} onClick={() => setMuted((m) => !m)}>
                {muted ? "Sound on" : "Sound off"}
              </button>
            </div>
          </>
        )}
      </dialog>
    </FilmContext>
  );
}
