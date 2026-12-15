import type { Metadata } from "next";
import { SplitHeading } from "@/components/motion/SplitHeading";
import { TransitionLink } from "@/providers/TransitionProvider";

export const metadata: Metadata = { title: "Prototypes" };

const items = [
  ["/lab/type", "Type and reveals", "Rolling letters, text and image masks"],
  ["/lab/media", "Media", "Hover previews, cursors, film player"],
  ["/lab/transitions/one", "Transitions", "Four routes for stress testing"],
  ["/lab/scroll", "Scroll", "Native and Lenis, side by side"],
] as const;

export default function Lab() {
  return (
    <main className="zx-wrap pt-36 pb-24">
      <SplitHeading as="h1" className="zx-display text-[length:var(--text-d2)]">
        Prototypes
      </SplitHeading>
      <ul className="mt-14 border-t border-line">
        {items.map(([href, name, note]) => (
          <li key={href} className="border-b border-line">
            <TransitionLink href={href} className="zx-index">
              <span className="zx-display text-[length:var(--text-d4)]">{name}</span>
              <span className="text-muted">{note}</span>
            </TransitionLink>
          </li>
        ))}
      </ul>
    </main>
  );
}
