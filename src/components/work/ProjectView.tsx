import { LoopVideo } from "@/components/media/LoopVideo";
import { PlayReel } from "@/components/media/PlayReel";
import { Reveal } from "@/components/motion/Reveal";
import { SplitHeading } from "@/components/motion/SplitHeading";
import { WordFill } from "@/components/motion/WordFill";
import { CardRows } from "@/components/work/CardRows";
import { Gallery } from "@/components/work/Gallery";
import { ClipFrame, ProjectBlocks } from "@/components/work/ProjectBlocks";
import { ProjectCover } from "@/components/work/ProjectPlaceholder";
import { WorkCard } from "@/components/work/WorkCard";
import { CmsImage } from "@/components/media/CmsImage";
import type { ProjectEntry } from "@/lib/content/projects";
import { services } from "@/lib/content/site";
import { TransitionLink } from "@/providers/TransitionProvider";

/** The body of a project page. The live page and the studio's draft preview both render this. */
export function ProjectView({ project, all }: { project: ProjectEntry; all: ProjectEntry[] }) {
  const i = Math.max(0, all.findIndex((p) => p.slug === project.slug));
  const others = all.filter((p) => p.slug !== project.slug);
  const at = (n: number) => all[(i + n + all.length) % all.length]!;
  const related = [2, 3, 4].map(at).filter((p, k, list) => p.slug !== project.slug && list.findIndex((x) => x.slug === p.slug) === k);
  const hero = project.coverPic?.src ?? project.cover ?? "";
  const meta = [project.client, project.year, project.location].filter(Boolean);
  const story = [
    ["The brief", project.requirements],
    ["Our approach", project.approach],
    ["What we delivered", project.deliverables],
  ].filter(([, t]) => t) as [string, string][];
  const sample = project.placeholder !== false;
  return (
    <main className="pt-[var(--header)]">
      <div className="zx-wrap">
        <div data-flight-target={project.slug} data-film-frame className="zx-project__hero">
          <ProjectCover project={project} sizes="92vw" eager alt={project.coverPic?.alt || project.title} />
          {project.highlight && <LoopVideo desktop={project.highlight.src} poster={project.highlight.poster?.src} className="zx-loop zx-project__loop" />}
        </div>
        <div className="zx-project__bar">
          <TransitionLink href="/work" className="zx-back">
            ← All work
          </TransitionLink>
          {project.film && <PlayReel film={{ src: project.film, poster: project.mainVideo?.poster?.src ?? hero, title: project.title, ratio: project.mainVideo ? project.mainVideo.width / project.mainVideo.height : 1.6 }} />}
        </div>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            {meta.length > 0 && <p className="zx-project__meta">{meta.join(" · ")}</p>}
            <SplitHeading as="h1" className="zx-display text-[length:var(--text-d3)]">
              {project.title}
            </SplitHeading>
          </div>
          <ul className="flex flex-wrap gap-2">
            {sample && <li className="zx-tag is-blue">Sample project</li>}
            {project.services.map((s) => (
              <li key={s}>
                <TransitionLink href={`/services/${s}`} className="zx-tag">
                  {services.find((x) => x.slug === s)?.name ?? s}
                </TransitionLink>
              </li>
            ))}
            {project.categories?.map((c) => (
              <li key={c} className="zx-tag">
                {c}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {project.text && (
        <section className="zx-section zx-narrow">
          <WordFill className="zx-statement text-center">{project.text}</WordFill>
        </section>
      )}

      {story.length > 0 ? (
        <section className="zx-section zx-narrow zx-story">
          {story.map(([h, t]) => (
            <Reveal key={h}>
              <h2 className="zx-label">{h}</h2>
              <p className="zx-story__text">{t}</p>
            </Reveal>
          ))}
        </section>
      ) : (
        sample && (
          <section className="zx-section zx-narrow">
            <Reveal>
              <p className="zx-article">
                This text is temporary. A finished case study will explain what the client needed, what was made and why it was made that way. It should stay short and let the pictures carry most of the weight.
              </p>
            </Reveal>
          </section>
        )
      )}

      {project.blocks?.length ? (
        <section className="zx-section">
          <ProjectBlocks blocks={project.blocks} title={project.title} />
        </section>
      ) : (
        (sample || project.gallery.length > 0) && (
          <section className="zx-section">
            <Gallery images={project.gallery} number={project.number} title={project.title} />
          </section>
        )
      )}

      {(project.reels?.length || project.extraVideos?.length) ? (
        <section className="zx-section zx-wrap">
          <SplitHeading className="zx-display mb-10 text-[length:var(--text-d2)]">More from the shoot</SplitHeading>
          <div className="zx-reels">
            {project.reels?.map((c, k) => <ClipFrame key={`r${k}`} clip={c} title={`${project.title}, reel ${k + 1}`} sizes="(min-width: 900px) 30vw, 80vw" className="is-reel" />)}
            {project.extraVideos?.map((c, k) => <ClipFrame key={`v${k}`} clip={c} title={`${project.title}, film ${k + 1}`} sizes="(min-width: 900px) 60vw, 100vw" className="is-wide" />)}
          </div>
        </section>
      ) : null}

      {project.bts?.length ? (
        <section className="zx-section zx-wrap">
          <SplitHeading className="zx-display mb-10 text-[length:var(--text-d2)]">Behind the scenes</SplitHeading>
          <div className="zx-bts-strip">
            {project.bts.map((m, k) =>
              m.kind === "video" ? (
                <ClipFrame key={m.id + k} clip={m.clip} title={`${project.title}, behind the scenes`} sizes="(min-width: 900px) 30vw, 80vw" />
              ) : (
                <figure key={m.id + k} className="zx-block__pic" style={{ aspectRatio: `${m.pic.width} / ${m.pic.height}` }}>
                  <CmsImage pic={m.pic} sizes="(min-width: 900px) 30vw, 80vw" />
                </figure>
              ),
            )}
          </div>
        </section>
      ) : null}

      {related.length > 0 && (
        <section className="zx-section zx-wrap">
          <SplitHeading className="zx-display mb-10 text-[length:var(--text-d2)]">Related work</SplitHeading>
          <CardRows className="zx-feature">
            {related.map((p) => (
              <div key={p.slug} data-span={4}>
                <WorkCard project={p} sizes="(min-width: 900px) 33vw, 100vw" />
              </div>
            ))}
          </CardRows>
        </section>
      )}

      {others.length > 0 && (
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
      )}
    </main>
  );
}
