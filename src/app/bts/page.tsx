import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CmsImage } from "@/components/media/CmsImage";
import { Reveal } from "@/components/motion/Reveal";
import { SplitHeading } from "@/components/motion/SplitHeading";
import { CallToAction } from "@/components/site/CallToAction";
import { ClipFrame } from "@/components/work/ProjectBlocks";
import { btsView } from "@/lib/cms/public";
import { TransitionLink } from "@/providers/TransitionProvider";

export const metadata: Metadata = { title: "Behind the scenes", description: "How ZORX Media plans, lights, flies and shoots: the crew at work." };

/** Exists once there is published behind-the-scenes content in the Content Studio. */
export default async function Page() {
  const items = await btsView();
  if (!items.length) notFound();
  return (
    <main>
      <div className="zx-wrap pt-[calc(var(--header)+4rem)]">
        <SplitHeading as="h1" className="zx-display text-[length:var(--text-d0)]">
          Behind the scenes
        </SplitHeading>
        <p className="zx-lead mt-6 mb-16 max-w-[34rem] text-muted">The crew at work: the setups, the flights and the moments between takes.</p>
      </div>
      {items.map((b) => (
        <section key={b.id} className="zx-section zx-wrap zx-bts">
          <Reveal>
            <header className="zx-bts__head">
              <div>
                {b.category && <p className="zx-label">{b.category}</p>}
                <h2 className="zx-display text-[length:var(--text-d3)]">{b.title}</h2>
              </div>
              {b.project && (
                <TransitionLink href={`/work/${b.project.slug}`} className="zx-link font-semibold uppercase">
                  See {b.project.title} <span aria-hidden>→</span>
                </TransitionLink>
              )}
            </header>
            {b.description && <p className="zx-bts__text">{b.description}</p>}
          </Reveal>
          <div className="zx-bts-strip">
            {b.media.map((m, k) =>
              m.kind === "video" ? (
                <ClipFrame key={m.id + k} clip={m.clip} title={b.title} sizes="(min-width: 900px) 30vw, 80vw" />
              ) : (
                <figure key={m.id + k} className="zx-block__pic" style={{ aspectRatio: `${m.pic.width} / ${m.pic.height}` }}>
                  <CmsImage pic={m.pic} sizes="(min-width: 900px) 30vw, 80vw" />
                  {m.pic.caption && <figcaption>{m.pic.caption}</figcaption>}
                </figure>
              ),
            )}
          </div>
        </section>
      ))}
      <CallToAction title="Want to be on set?" sticker="camera" />
    </main>
  );
}
