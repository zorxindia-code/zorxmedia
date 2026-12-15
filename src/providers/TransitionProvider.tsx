"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, use, useCallback, useEffect, useLayoutEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { pageName } from "@/lib/content/site";
import { isReduced } from "@/lib/motion/env";
import { ScrollTrigger } from "@/lib/motion/gsap";
import { scroll } from "@/lib/motion/scroll";
import { transition, type Flight } from "@/lib/transition/engine";
import { positionStore } from "@/lib/transition/history";

type Navigate = (href: string, options?: { flight?: Flight }) => void;
// Outside the provider, fall back to a normal page load rather than a dead link.
const NavigateContext = createContext<Navigate>((href) => location.assign(href));
export const useNavigate = () => use(NavigateContext);

/** `chrome` is the part that persists between pages, such as the header. */
export function TransitionProvider({ chrome, children }: { chrome?: ReactNode; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const page = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const shown = useRef(pathname);
  const traversing = useRef(false);
  const hash = useRef("");

  const navigate = useCallback<Navigate>(
    (href, options) => {
      const url = new URL(href, location.href);
      const here = location.pathname === url.pathname;
      if (here && shown.current === url.pathname) {
        if (url.search !== location.search) router.push(href, { scroll: false });
        else scroll.glide(url.hash ? anchorY(url.hash) : 0);
        return;
      }
      traversing.current = false;
      hash.current = url.hash;
      if (!transition.pending) positionStore.remember();
      transition.begin({ y: 0, from: window.scrollY, flight: options?.flight, label: pageName(url.pathname), onStall: () => location.assign(url) });
      router.push(href, { scroll: false });
    },
    [router],
  );

  // Children's layout effects have already run, so their hidden start states are set.
  useLayoutEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    transition.commit(traversing.current ? positionStore.recall() : hash.current ? anchorY(hash.current) : 0);
    positionStore.remember();
    traversing.current = false;
    hash.current = "";
    return transition.whenLanded(() => {
      const active = document.activeElement;
      // Leave focus alone if the visitor has already moved it into the page.
      if (!active || !page.current?.contains(active)) page.current?.focus({ preventScroll: true });
    });
  }, [pathname]);

  useEffect(() => {
    const detach = transition.attach(page.current!, stage.current!);
    const forget = positionStore.attach();
    // Chromium and Firefox restore a reload themselves. WebKit does not once
    // scrollRestoration has been manual, so finish the job.
    const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (entry?.type !== "navigate" && !window.scrollY && !location.hash) scroll.jump(positionStore.recall());
    // The layout held the page back for this reload. Put every scene at its scroll position, then show it.
    const doc = document.documentElement;
    if ("restore" in doc.dataset) {
      ScrollTrigger.refresh();
      // Finish any smoothing, so nothing catches up from the top. Without smoothing there is no tween.
      ScrollTrigger.getAll().forEach((t) => (t.getTween() as gsap.core.Tween | 0 | undefined) && t.getTween().progress(1));
      delete doc.dataset.restore;
      if (!isReduced()) page.current!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out" });
    }
    // Capture phase on window runs before Next's own popstate handler, so the
    // outgoing page is still in the DOM when it is photographed.
    const onPop = () => {
      const target = location.pathname;
      if (target === shown.current) {
        transition.cancel();
        return;
      }
      traversing.current = true;
      transition.begin({ y: positionStore.recall(), from: positionStore.y, label: pageName(target), onStall: () => location.reload() });
    };
    window.addEventListener("popstate", onPop, { capture: true });
    return () => {
      window.removeEventListener("popstate", onPop, { capture: true });
      forget();
      detach();
    };
  }, []);

  return (
    <NavigateContext value={navigate}>
      {chrome}
      <div ref={page} id="page" tabIndex={-1}>
        {children}
      </div>
      <div ref={stage} className="zx-stage" aria-hidden inert />
    </NavigateContext>
  );
}

const anchorY = (id: string) => {
  const el = document.getElementById(decodeURIComponent(id.slice(1)));
  return el ? Math.max(0, el.getBoundingClientRect().top + window.scrollY - 96) : 0;
};

type Props = Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & {
  href: string;
  /** Returns the media that should fly to the matching data-flight-target. */
  flight?: () => Flight | undefined;
};

/** next/link with a transition. Modified clicks, new tabs and no-JS behave normally. */
export function TransitionLink({ href, flight, ...props }: Props) {
  const navigate = useNavigate();
  return (
    <Link
      {...props}
      href={href}
      onNavigate={(e) => {
        e.preventDefault();
        navigate(href, { flight: flight?.() });
      }}
    />
  );
}
