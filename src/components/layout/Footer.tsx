"use client";

import { useRef } from "react";
import { Media } from "@/components/media/Media";
import { InstagramLink, OfficeLink, PartOf, PhoneLink } from "@/components/site/ContactLinks";
import { Logo } from "@/components/site/Logo";
import { Sticker } from "@/components/site/Sticker";
import { contact, services } from "@/lib/content/site";
import { gsap } from "@/lib/motion/gsap";
import { scroll } from "@/lib/motion/scroll";
import { useMotion } from "@/lib/motion/useMotion";
import { TransitionLink } from "@/providers/TransitionProvider";

const links = [
  { title: "Services", items: services.map((s) => ({ href: `/services/${s.slug}`, label: s.name })) },
  { title: "ZORX Media", items: [{ href: "/work", label: "Work" }, { href: "/about", label: "About" }, { href: "/contact", label: "Contact" }] },
];

export function Footer() {
  const sign = useRef<HTMLDivElement>(null);
  // The two lines part and the picture opens between them as the page ends.
  useMotion((el) => {
    const frame = el.querySelector(".zx-sign__frame")!;
    const [top, bottom] = el.querySelectorAll(".zx-sign__line");
    const shift = () => (frame as HTMLElement).offsetHeight * 0.44;
    gsap
      .timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: el, start: "top 70%", end: "bottom bottom", scrub: scroll.scrub, invalidateOnRefresh: true } })
      .fromTo(frame, { clipPath: "inset(44% 0% 44% 0% round 2rem)" }, { clipPath: "inset(0% 0% 0% 0% round 2rem)" }, 0)
      .fromTo(top!, { y: shift }, { y: 0 }, 0)
      .fromTo(bottom!, { y: () => -shift() }, { y: 0 }, 0);
  }, sign);

  return (
    <footer className="zx-footer">
      <div className="zx-footer__top">
        <div>
          <TransitionLink href="/" aria-label="ZORX Media, home" className="inline-block">
            <Logo alt="" className="zx-footer__logo" />
          </TransitionLink>
          <div className="zx-footer__contact">
            <OfficeLink />
            <p>
              <PhoneLink />
            </p>
            {contact.email && (
              <p>
                <a href={`mailto:${contact.email}`} className="zx-out">{contact.email}</a>
              </p>
            )}
            <p>
              <InstagramLink>Instagram</InstagramLink>
            </p>
          </div>
        </div>
        {links.map((g) => (
          <nav key={g.title} aria-label={g.title}>
            <ul>
              {g.items.map((l) => (
                <li key={l.href}>
                  <TransitionLink href={l.href}>{l.label}</TransitionLink>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <p className="text-muted">Photography on this site is temporary. Projects are samples, not client work.</p>
      </div>
      <div className="zx-footer__base">
        <span>© 2026 ZORX Media</span>
        <span>
          <PartOf />
        </span>
      </div>
      <div ref={sign} className="zx-sign">
        <p className="sr-only">Loud on screen, quiet on set</p>
        <p aria-hidden className="zx-sign__line">
          <span>Loud</span> <small>on</small> <span>Screen</span>
        </p>
        <div className="zx-sign__wrap">
          <Media folder="site/footer" motion="visible" sizes="92vw" className="zx-sign__frame" />
          <Sticker name="camera" className="zx-sign__sticker" />
        </div>
        <p aria-hidden className="zx-sign__line is-right">
          <span>Quiet</span> <small>on</small> <span>Set</span>
        </p>
      </div>
      <button type="button" className="zx-top" onClick={() => scroll.glide(0)}>
        Back to top ↑
      </button>
    </footer>
  );
}
