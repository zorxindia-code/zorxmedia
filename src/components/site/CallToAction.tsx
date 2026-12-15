import { SplitHeading } from "@/components/motion/SplitHeading";
import { TransitionLink } from "@/providers/TransitionProvider";
import type { StickerName } from "@/lib/content/site";
import { Sticker } from "./Sticker";

export function CallToAction({ title, sticker }: { title: string; sticker: StickerName }) {
  return (
    <section className="zx-section zx-wrap">
      <div className="zx-cta">
        <SplitHeading className="zx-display text-[length:var(--text-d1)]">{title}</SplitHeading>
        <TransitionLink href="/contact" className="zx-button is-light">
          Start a project
        </TransitionLink>
        <Sticker name={sticker} className="zx-cta__sticker" />
      </div>
    </section>
  );
}
