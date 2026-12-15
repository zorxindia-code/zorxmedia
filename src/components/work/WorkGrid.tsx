"use client";

import { Flip } from "gsap/Flip";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { isReduced } from "@/lib/motion/env";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import type { ProjectEntry } from "@/lib/content/projects";
import { services } from "@/lib/content/site";
import { useCardReveal } from "@/lib/motion/useCardReveal";
import { WorkCard } from "./WorkCard";

gsap.registerPlugin(Flip);

// Twelve-column rhythm measured on the reference: 7+5, 4+4+4, 5+7, 6+6.
const spans = [7, 5, 4, 4, 4, 5, 7, 6, 6];

// Reading the address this way keeps every card in the static HTML. useSearchParams in
// the grid itself would leave it out, and the page would grow after it was first painted.
const watchers = new Set<() => void>();
const watch = (fn: () => void) => {
  watchers.add(fn);
  return () => void watchers.delete(fn);
};
const fromAddress = () => new URLSearchParams(window.location.search).get("service");

/** Tells the grid when Next.js has changed the address. */
function AddressWatcher() {
  const params = useSearchParams();
  useLayoutEffect(() => watchers.forEach((fn) => fn()), [params]);
  return null;
}

/** The URL is the only filter state, so links, refresh and back all agree. */
export function WorkGrid({ projects }: { projects: ProjectEntry[] }) {
  const pathname = usePathname();
  const requested = useSyncExternalStore(watch, fromAddress, () => null);
  const active = services.some((s) => s.slug === requested) ? requested : null;
  const grid = useRef<HTMLUListElement>(null);
  const before = useRef<Flip.FlipState | null>(null);
  useCardReveal(grid, [active]);
  const list = projects.filter((p) => !active || p.services.includes(active));

  const choose = (slug: string | null) => {
    if (slug === active) return;
    const go = () => {
      before.current = isReduced() || !grid.current ? null : Flip.getState([...grid.current.children]);
      window.history.pushState(null, "", slug ? `${pathname}?service=${slug}` : pathname);
    };
    const leaving = [...(grid.current?.children ?? [])].filter((el) => slug && !(el as HTMLElement).dataset.services?.split(" ").includes(slug));
    gsap.killTweensOf([...(grid.current?.children ?? [])]);
    if (isReduced() || !leaving.length) go();
    else gsap.to(leaving, { opacity: 0, scale: 0.97, y: 12, duration: 0.3, ease: "power2.in", stagger: 0.012, onComplete: go });
  };

  // Tweens started by a click are not owned by any effect, so stop them here.
  useLayoutEffect(() => {
    const el = grid.current;
    return () => gsap.killTweensOf([...(el?.children ?? [])]);
  }, []);

  useLayoutEffect(() => {
    const state = before.current;
    before.current = null;
    if (!state || !grid.current) return;
    const items = [...grid.current.children];
    gsap.set(items, { clearProps: "opacity,transform" });
    const flip = Flip.from(state, {
      targets: items,
      duration: 0.75,
      ease: "power4.inOut",
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6, delay: 0.25, ease: "power3.out", stagger: 0.04 }),
      onComplete: () => {
        gsap.set(items, { clearProps: "all" });
        ScrollTrigger.refresh();
      },
    });
    return () => void flip.kill();
  }, [active]);

  return (
    <>
      <Suspense>
        <AddressWatcher />
      </Suspense>
      <div className="zx-filters" role="group" aria-label="Filter projects">
        {[{ slug: null, name: "All" }, ...services].map((s) => (
          <button key={s.name} type="button" aria-pressed={active === s.slug} onClick={() => choose(s.slug)}>
            {s.name} <sup>{s.slug ? projects.filter((p) => p.services.includes(s.slug!)).length : projects.length}</sup>
          </button>
        ))}
      </div>
      <p className="sr-only" role="status">
        {list.length} projects shown
      </p>
      <ul ref={grid} className="zx-grid">
        {list.map((p, i) => (
          <li key={p.slug} data-flip-id={p.slug} data-services={p.services.join(" ")} data-span={spans[i % spans.length]}>
            <WorkCard project={p} eager={i < 2} sizes={`(min-width: 900px) ${Math.round((spans[i % spans.length]! / 12) * 100)}vw, (min-width: 640px) 50vw, 100vw`} />
          </li>
        ))}
      </ul>
    </>
  );
}
