import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LoopVideo } from "@/components/media/LoopVideo";
import { Reveal } from "@/components/motion/Reveal";
import { SplitHeading } from "@/components/motion/SplitHeading";
import { loop } from "@/lib/content/placeholders";
import { TransitionLink } from "@/providers/TransitionProvider";

const pages = {
  one: { art: "orbit", tone: "" },
  two: { art: "signal", tone: "is-ink" },
  three: { art: "fold", tone: "" },
  four: { art: "tide", tone: "is-ink" },
} as const;
type Id = keyof typeof pages;
type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(pages).map((id) => ({ id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Transition ${(await params).id}` };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const page = pages[id as Id];
  if (!page) notFound();
  const links = (Object.keys(pages) as Id[]).filter((k) => k !== id);
  const nav = (
    <ul className="flex flex-wrap gap-3">
      {links.map((k) => (
        <li key={k}>
          <TransitionLink href={`/lab/transitions/${k}`} className="zx-button capitalize">
            Page {k}
          </TransitionLink>
        </li>
      ))}
    </ul>
  );
  return (
    <main className={`zx-tone ${page.tone} pt-36 pb-32`} data-page={id}>
      <div className="zx-wrap">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <SplitHeading as="h1" className="zx-display text-[length:var(--text-d1)]">{`Page ${id}`}</SplitHeading>
          {nav}
        </div>
        <LoopVideo {...loop(page.art)} className="mt-10 aspect-[16/9] w-full rounded-[var(--radius-frame)] object-cover" />
        {["First", "Second", "Third"].map((n) => (
          <section key={n} className="zx-section">
            <SplitHeading className="zx-display text-[length:var(--text-d3)]">{`${n} marker`}</SplitHeading>
            <Reveal className="mt-8 max-w-[41rem]">
              <p className="zx-lead">Scroll to a marker, leave, then use the browser back button. This page should reopen at the same marker.</p>
            </Reveal>
          </section>
        ))}
        {nav}
      </div>
    </main>
  );
}
