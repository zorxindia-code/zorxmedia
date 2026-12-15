"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { watchBackdrop } from "@/lib/motion/backdrop";
import { scroll } from "@/lib/motion/scroll";
import { transition } from "@/lib/transition/engine";
import { InstagramLink, OfficeLink, ParentLink, PhoneLink } from "@/components/site/ContactLinks";
import { Logo } from "@/components/site/Logo";
import { services, still } from "@/lib/content/site";
import Image from "next/image";
import { TransitionLink } from "@/providers/TransitionProvider";

const START = 80; // never hide above this
const TURN = 10; // change of direction needed to hide or show

const links = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  const bar = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const [drop, setDrop] = useState(false);
  const [menu, setMenu] = useState(false);

  // Close on arrival, not on click, so the menu leaves with the outgoing page.
  const [at, setAt] = useState(pathname);
  if (at !== pathname) {
    setAt(pathname);
    setDrop(false);
    setMenu(false);
  }

  // Direct DOM writes: this runs on every scroll event and must not re-render.
  useEffect(() => {
    let turn = window.scrollY;
    const onScroll = () => {
      const el = bar.current;
      if (!el || transition.busy) {
        turn = window.scrollY;
        return;
      }
      const y = window.scrollY;
      const hidden = "hidden" in el.dataset;
      if (y < START) {
        delete el.dataset.hidden;
        turn = y;
      } else if (hidden ? y > turn : y < turn) turn = y;
      else if (Math.abs(y - turn) > TURN) {
        if (hidden) delete el.dataset.hidden;
        else if (!el.contains(document.activeElement) && !el.dataset.open) el.dataset.hidden = "";
        turn = y;
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const inner = bar.current!.querySelector<HTMLElement>(".zx-header__bar")!;
    return watchBackdrop(inner, [...inner.querySelectorAll<HTMLElement>(".zx-mark, .zx-header__note, .zx-link")]);
  }, []);

  useEffect(() => {
    if (!drop && !menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setDrop(false);
      setMenu(false);
      bar.current?.querySelector<HTMLElement>(menu ? ".zx-burger" : "[aria-controls=zx-drop]")?.focus();
    };
    const onOutside = (e: PointerEvent) => {
      if (drop && !(e.target as Element).closest(".zx-drop-root")) setDrop(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onOutside);
    const page = document.getElementById("page");
    const unlock = menu ? scroll.lock() : undefined;
    if (menu) page?.setAttribute("inert", "");
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onOutside);
      unlock?.();
      page?.removeAttribute("inert");
    };
  }, [drop, menu]);

  // The burger is hidden from 900px; do not strand an open menu on rotation.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 900px)");
    const onWide = () => setMenu(false);
    wide.addEventListener("change", onWide);
    return () => wide.removeEventListener("change", onWide);
  }, []);

  const current = (href: string) => (pathname === href || (href !== "/" && pathname.startsWith(`${href}/`)) ? "page" : undefined);

  return (
    <header ref={bar} data-chrome data-open={drop || menu ? "" : undefined} className="zx-header">
      <div className="zx-header__bar">
        <TransitionLink href="/" className="zx-mark" aria-label="ZORX Media, home">
          <Logo alt="" eager />
        </TransitionLink>
        <p className="zx-header__note">Video, photography, drone and social media.</p>

        <nav className="zx-nav" aria-label="Main">
          <TransitionLink href="/work" className="zx-link" aria-current={current("/work")}>
            Work
          </TransitionLink>
          <div className="zx-drop-root">
            <button type="button" className="zx-link" aria-expanded={drop} aria-controls="zx-drop" onClick={() => setDrop((d) => !d)}>
              Services <span aria-hidden className="zx-caret">↓</span>
            </button>
            <ul id="zx-drop" className="zx-drop" data-on={drop ? "" : undefined} inert={!drop}>
              {services.map((p) => (
                <li key={p.slug}>
                  <TransitionLink href={`/services/${p.slug}`} aria-current={current(`/services/${p.slug}`)}>
                    <Image src={still(`services/${p.slug}`)} alt="" width={160} height={100} sizes="80px" />
                    <strong>{p.name}</strong>
                    <span>{p.line}</span>
                  </TransitionLink>
                </li>
              ))}
            </ul>
          </div>
          {links.map((l) => (
            <TransitionLink key={l.href} href={l.href} className="zx-link" aria-current={current(l.href)}>
              {l.label}
            </TransitionLink>
          ))}
        </nav>

        <button type="button" className="zx-link zx-burger" aria-expanded={menu} aria-controls="zx-menu" onClick={() => setMenu((m) => !m)}>
          {menu ? "Close" : "Menu"}
        </button>
      </div>

      <div id="zx-menu" className="zx-menu" data-on={menu ? "" : undefined} inert={!menu}>
        <ul>
          {[{ href: "/work", label: "Work" }, ...links].map((l) => (
            <li key={l.href}>
              <TransitionLink href={l.href} aria-current={current(l.href)}>
                {l.label}
              </TransitionLink>
            </li>
          ))}
        </ul>
        <ul className="zx-menu__sub">
          {services.map((l) => (
            <li key={l.slug}>
              <TransitionLink href={`/services/${l.slug}`} aria-current={current(`/services/${l.slug}`)}>
                {l.name}
              </TransitionLink>
            </li>
          ))}
        </ul>
        <div className="zx-menu__contact">
          <PhoneLink />
          <InstagramLink>Instagram</InstagramLink>
          <OfficeLink />
          <ParentLink />
        </div>
        <Logo alt="" className="zx-menu__logo" />
      </div>
    </header>
  );
}
