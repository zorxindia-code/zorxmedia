import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SplitHeading } from "@/components/motion/SplitHeading";
import { WordFill } from "@/components/motion/WordFill";
import { ServiceHero } from "@/components/service/ServiceHero";
import { SetPiece } from "@/components/service/SetPiece";
import { WhatWeDo } from "@/components/service/WhatWeDo";
import { CallToAction } from "@/components/site/CallToAction";
import { CardRows } from "@/components/work/CardRows";
import { WorkCard } from "@/components/work/WorkCard";
import { PlayReel } from "@/components/media/PlayReel";
import { serviceView, siteProjects } from "@/lib/cms/public";
import { services, type StickerName } from "@/lib/content/site";
import { TransitionLink } from "@/providers/TransitionProvider";

type Props = { params: Promise<{ slug: string }> };
const closing: Record<string, [string, StickerName]> = {
  film: ["Let's roll on yours", "camera"],
  photography: ["Let's frame yours", "rangefinder"],
  aerial: ["Let's get it off the ground", "drone"],
  social: ["Let's stop some thumbs", "skater"],
};

export const dynamicParams = false;
export const generateStaticParams = () => services.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const s = services.find((x) => x.slug === slug);
  const view = s ? await serviceView(slug) : null;
  return { title: s?.name, description: view?.description ?? s?.line };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const service = services.find((s) => s.slug === slug);
  if (!service) notFound();
  const [title, sticker] = closing[slug]!;
  const view = await serviceView(slug);
  const all = await siteProjects();
  // Projects chosen in the studio come first, then the newest live ones for this service.
  const picked = (view?.related ?? []).map((id) => all.find((p) => p.id === id)).filter((p) => p !== undefined);
  const work = [...picked, ...all.filter((p) => p.services.includes(slug) && !picked.includes(p))].slice(0, 3);
  return (
    <main>
      <ServiceHero key={slug} service={service} cover={view?.cover} />
      <section className="zx-section zx-narrow">
        <WordFill className="zx-statement text-center">{view?.description ?? service.statement}</WordFill>
        {view?.promo && (
          <div data-film-frame className="zx-service__promo">
            <PlayReel film={{ src: view.promo.src, poster: view.promo.poster?.src ?? "", title: `${service.name} film`, ratio: view.promo.width / view.promo.height }} label={`Watch the ${service.name.toLowerCase()} film`} />
          </div>
        )}
      </section>
      <div className="pt-[var(--section)]">
        <WhatWeDo service={service} gallery={view?.gallery} />
      </div>
      <SetPiece set={service.set} />
      <section className="zx-section zx-wrap">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <SplitHeading className="zx-display text-[length:var(--text-d2)]">{`${service.name} work`}</SplitHeading>
          <TransitionLink href={`/work?service=${slug}`} className="zx-button">
            See all
          </TransitionLink>
        </div>
        <CardRows className="zx-feature">
          {work.map((p) => (
            <div key={p.slug} data-span={4}>
              <WorkCard project={p} sizes="(min-width: 900px) 33vw, 100vw" />
            </div>
          ))}
        </CardRows>
      </section>
      <section className="zx-section zx-wrap zx-faq">
        <SplitHeading className="zx-display text-[length:var(--text-d2)]">Good questions</SplitHeading>
        <div>
          {service.faq.map((f) => (
            <details key={f.q} name="faq">
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>
      <CallToAction title={title} sticker={sticker} />
    </main>
  );
}
