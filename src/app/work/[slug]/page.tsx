import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlayReel } from "@/components/media/PlayReel";
import { Reveal } from "@/components/motion/Reveal";
import { SplitHeading } from "@/components/motion/SplitHeading";
import { WordFill } from "@/components/motion/WordFill";
import { CardRows } from "@/components/work/CardRows";
import { Gallery } from "@/components/work/Gallery";
import { ProjectCover } from "@/components/work/ProjectPlaceholder";
import { WorkCard } from "@/components/work/WorkCard";
import { getProjects } from "@/lib/content/projects";
import { projects, services } from "@/lib/content/site";
import { TransitionLink } from "@/providers/TransitionProvider";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  // Samples, not client work: keep them out of search results until real projects replace them.
  return { title: projects.find((p) => p.slug === slug)?.title, robots: { index: false, follow: true } };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const all = getProjects();
  const i = all.findIndex((p) => p.slug === slug);
  const project = all[i];
  if (!project) notFound();
  const at = (n: number) => all[(i + n + all.length) % all.length]!;
  const hero = project.cover ?? "";
  return (
    <main className="pt-[var(--header)]">
      <div className="zx-wrap">
        <div data-flight-target={slug} data-film-frame className="zx-project__hero">
          <ProjectCover project={project} sizes="92vw" eager alt={project.title} />
        </div>
        <div className="zx-project__bar">
          <TransitionLink href="/work" className="zx-back">
            ← All work
          </TransitionLink>
          {project.film && <PlayReel film={{ src: project.film, poster: hero, title: project.title, ratio: 1.6 }} />}
        </div>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <SplitHeading as="h1" className="zx-display text-[length:var(--text-d3)]">
            {project.title}
          </SplitHeading>
          <ul className="flex flex-wrap gap-2">
            <li className="zx-tag is-blue">Sample project</li>
            {project.services.map((s) => (
              <li key={s}>
                <TransitionLink href={`/services/${s}`} className="zx-tag">
                  {services.find((x) => x.slug === s)!.name}
                </TransitionLink>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <section className="zx-section zx-narrow">
        <WordFill className="zx-statement text-center">{project.text}</WordFill>
      </section>

      <section className="zx-section zx-narrow">
        <Reveal>
          <p className="zx-article">
            This text is temporary. A finished case study will explain what the client needed, what was made and why it was made that way. It should stay short and let the pictures carry most of the weight.
          </p>
        </Reveal>
      </section>

      <section className="zx-section">
        <Gallery images={project.gallery} number={project.number} title={project.title} />
      </section>

      <section className="zx-section zx-wrap">
        <SplitHeading className="zx-display mb-10 text-[length:var(--text-d2)]">Related work</SplitHeading>
        <CardRows className="zx-feature">
          {[2, 3, 4].map((n) => (
            <div key={at(n).slug} data-span={4}>
              <WorkCard project={at(n)} sizes="(min-width: 900px) 33vw, 100vw" />
            </div>
          ))}
        </CardRows>
      </section>

      <section className="zx-section zx-wrap" aria-label="More projects">
        <CardRows className="zx-feature">
          <div data-span={4}>
            <WorkCard project={at(-1)} sweep={-1} sizes="(min-width: 900px) 33vw, 100vw" />
          </div>
          <div data-span={8}>
            <WorkCard project={at(1)} sweep={1} sizes="(min-width: 900px) 66vw, 100vw" />
          </div>
        </CardRows>
      </section>
    </main>
  );
}
