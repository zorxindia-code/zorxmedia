import Image from "next/image";
import { CmsImage } from "@/components/media/CmsImage";
import type { ProjectEntry } from "@/lib/content/projects";

/** Solid numbered cover. Type scales with its own box, so it grows smoothly in transitions. */
export function ProjectPlaceholder({ number, label }: { number: number; label?: string }) {
  return (
    <div className="zx-pp" data-tone={number % 2 ? "blue" : "black"}>
      <span className="zx-pp__mask">
        <span className="zx-pp__n">{label ?? `Project ${String(number).padStart(2, "0")}`}</span>
      </span>
    </div>
  );
}

/** The real cover when there is one, the placeholder until then. */
export function ProjectCover({ project, sizes, eager, alt = "" }: { project: ProjectEntry; sizes: string; eager?: boolean; alt?: string }) {
  if (project.coverPic)
    return project.mobileCoverPic ? (
      <picture>
        <source media="(max-width: 699px)" srcSet={project.mobileCoverPic.srcSet} sizes="100vw" />
        <CmsImage pic={project.coverPic} sizes={sizes} eager={eager} alt={alt} className="zx-pp__img" />
      </picture>
    ) : (
      <CmsImage pic={project.coverPic} sizes={sizes} eager={eager} alt={alt} className="zx-pp__img" />
    );
  if (!project.cover) return <ProjectPlaceholder number={project.number} />;
  return <Image src={project.cover} alt={alt} fill sizes={sizes} loading={eager ? "eager" : "lazy"} className="zx-pp__img" />;
}
