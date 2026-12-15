import type { ReactNode } from "react";
import { contact } from "@/lib/content/site";

/** Opens another site in a new tab. The arrow is drawn, because phones turn the character into an emoji. */
function Out({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener" className="zx-out">
      {children}
      <svg viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
        <path d="M1.5 8.5 8 2M3 2h5v5" />
      </svg>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export const PhoneLink = () => (
  <a href={contact.phone.href} className="zx-out whitespace-nowrap">
    {contact.phone.label}
  </a>
);

export const InstagramLink = ({ children = contact.instagram.handle }: { children?: ReactNode }) => <Out href={contact.instagram.href}>{children}</Out>;

export const ParentLink = () => <Out href={contact.parent.href}>{contact.parent.name}</Out>;

export const OfficeLink = () => (
  <address className="not-italic">
    <a href={contact.office.map} target="_blank" rel="noopener" className="zx-out">
      {contact.office.lines.map((l) => (
        <span key={l} className="block">
          {l}
        </span>
      ))}
      <span className="sr-only"> (opens Google Maps in a new tab)</span>
    </a>
  </address>
);

/** "ZORX Media is a part of ZORX Interactive Agency." */
export const PartOf = () => (
  <>
    ZORX Media is a part of <ParentLink />
  </>
);
