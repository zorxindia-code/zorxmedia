"use client";

import { useRef } from "react";
import type { ProjectEntry } from "@/lib/content/projects";
import { serviceNames } from "@/lib/content/site";
import { TransitionLink } from "@/providers/TransitionProvider";
import { ProjectCover } from "./ProjectPlaceholder";

type Props = { project: ProjectEntry; sizes: string; eager?: boolean; /** 1 = next, -1 = previous: full-screen sweep instead of a card flight. */ sweep?: 1 | -1 };

export function WorkCard({ project, sizes, eager, sweep }: Props) {
  const media = useRef<HTMLDivElement>(null);
  return (
    <TransitionLink
      href={`/work/${project.slug}`}
      className="zx-card-link"
      data-cursor="view"
      data-card
      flight={() => (media.current ? { id: project.slug, media: media.current, sweep } : undefined)}
    >
      <div ref={media} className="zx-card-media">
        <ProjectCover project={project} sizes={sizes} eager={eager} />
      </div>
      <div className="zx-card-info">
        {sweep && <p className="zx-card-dir">{sweep > 0 ? "Next project" : "Previous project"}</p>}
        <div className="zx-card-caption">
          <h3>
            <span>{project.title}</span>
          </h3>
          <p>
            <span>{serviceNames(project)}</span>
          </p>
        </div>
      </div>
    </TransitionLink>
  );
}
