import { SplitHeading } from "@/components/motion/SplitHeading";
import { CardRows } from "@/components/work/CardRows";
import { WorkCard } from "@/components/work/WorkCard";
import { getProjects } from "@/lib/content/projects";
import { TransitionLink } from "@/providers/TransitionProvider";

const rows = [[12], [8, 4], [12]];
const starts = rows.map((_, i) => rows.slice(0, i).reduce((n, r) => n + r.length, 0));

/** The first four projects, in full-width and split rows. The rest live on /work. */
export function Featured() {
  const projects = getProjects();
  return (
    <section className="zx-section zx-wrap">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <SplitHeading className="zx-display text-[length:var(--text-d2)]">Selected work</SplitHeading>
        <TransitionLink href="/work" className="zx-button">
          All work
        </TransitionLink>
      </div>
      <CardRows className="grid gap-[var(--gap)]">
        {rows.map((row, r) => (
          <div key={r} className="zx-feature">
            {row.map((span, c) => {
              const project = projects[starts[r]! + c]!;
              return (
                <div key={project.slug} data-span={span}>
                  <WorkCard project={project} sizes={`(min-width: 900px) ${Math.round((span / 12) * 100)}vw, 100vw`} />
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
