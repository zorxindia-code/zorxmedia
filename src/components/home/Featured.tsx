import { SplitHeading } from "@/components/motion/SplitHeading";
import { CardRows } from "@/components/work/CardRows";
import { WorkCard } from "@/components/work/WorkCard";
import { featuredProjects } from "@/lib/cms/public";
import { TransitionLink } from "@/providers/TransitionProvider";

const rows = [[12], [8, 4], [12]];
const starts = rows.map((_, i) => rows.slice(0, i).reduce((n, r) => n + r.length, 0));

/** Four projects, chosen in the Content Studio (or the first four), in full-width and split rows. The rest live on /work. */
export async function Featured() {
  const projects = await featuredProjects();
  if (!projects.length) return null;
  return (
    <section className="zx-section zx-wrap">
      <SplitHeading className="zx-display mb-10 text-[length:var(--text-d2)]">Selected work</SplitHeading>
      <CardRows className="grid gap-[var(--gap)]">
        {rows.map((row, r) => (
          <div key={r} className="zx-feature">
            {row.map((span, c) => {
              const project = projects[starts[r]! + c];
              // Fewer than four live projects: the row's last card takes the whole row.
              if (!project) return null;
              const w = c === 0 && row.length > 1 && !projects[starts[r]! + 1] ? 12 : span;
              return (
                <div key={project.slug} data-span={w}>
                  <WorkCard project={project} sizes={`(min-width: 900px) ${Math.round((w / 12) * 100)}vw, 100vw`} />
                </div>
              );
            })}
          </div>
        ))}
      </CardRows>
      <div className="mt-8 flex justify-center">
        <TransitionLink href="/work" className="zx-link text-lg font-semibold uppercase">
          View all projects <span aria-hidden>→</span>
        </TransitionLink>
      </div>
    </section>
  );
}
