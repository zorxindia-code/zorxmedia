import type { Metadata } from "next";
import { FilmTrigger, PreviewRows } from "@/components/lab/MediaLab";
import { SplitHeading } from "@/components/motion/SplitHeading";

export const metadata: Metadata = { title: "Media" };

const cursors = [
  ["default", "Default"],
  ["pointer", "Link"],
  ["play", "Play"],
  ["view", "View"],
  ["grab", "Move"],
];

export default function Page() {
  return (
    <main className="zx-wrap pt-36 pb-40">
      <SplitHeading as="h1" className="zx-display text-[length:var(--text-d2)]">
        Film player
      </SplitHeading>
      <div className="mt-12 grid items-end gap-8 md:grid-cols-[2fr_1fr]">
        <FilmTrigger />
        <div>
          <p className="zx-lead mb-6">The player grows out of whatever opened it, then returns there.</p>
          <FilmTrigger small />
        </div>
      </div>

      <section className="zx-section">
        <SplitHeading className="zx-display mb-12 text-[length:var(--text-d3)]">Media previews</SplitHeading>
        <PreviewRows />
      </section>

      <section className="zx-section">
        <SplitHeading className="zx-display text-[length:var(--text-d3)]">Cursors</SplitHeading>
        <p className="zx-lead mt-6">Static cursor images set in CSS, on mouse and trackpad only.</p>
        <ul className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-5">
          {cursors.map(([id, name]) => (
            <li key={id} data-cursor={id} className="grid aspect-square place-items-center rounded-[var(--radius-card)] bg-surface">
              {name}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
