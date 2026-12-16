"use client";

import { InstagramLink, OfficeLink, PartOf, PhoneLink } from "@/components/site/ContactLinks";
import { Logo } from "@/components/site/Logo";
import { contact, services } from "@/lib/content/site";
import { scroll } from "@/lib/motion/scroll";
import { TransitionLink } from "@/providers/TransitionProvider";

const links = [
  { title: "Services", items: services.map((s) => ({ href: `/services/${s.slug}`, label: s.name })) },
  { title: "ZORX Media", items: [{ href: "/work", label: "Work" }, { href: "/about", label: "About" }, { href: "/contact", label: "Contact" }] },
];

export function Footer() {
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
      <button type="button" className="zx-top" onClick={() => scroll.glide(0)}>
        Back to top ↑
      </button>
    </footer>
  );
}
