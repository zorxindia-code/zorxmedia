import "server-only";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { ProjectExtras } from "@/lib/cms/view";
import { projects, type Project } from "./site";

/**
 * Real project images replace the numbered placeholder automatically:
 *   public/projects/<slug>/cover.webp       card, hero, related, next and previous
 *   public/projects/<slug>/01.webp, 02...   gallery
 *   public/projects/<slug>/film.mp4         adds the Play button
 * Any of webp, avif, jpg, jpeg or png. Read at build time.
 */
/** Built-in samples and Content Studio projects share this shape; the studio fills the extras. */
export type ProjectEntry = Project & ProjectExtras & { number: number; cover?: string; gallery: string[]; film?: string };

const image = /\.(webp|avif|jpe?g|png)$/i;

export function getProjects(): ProjectEntry[] {
  return projects.map((p, i) => {
    const dir = join(process.cwd(), "public", "projects", p.slug);
    const files = existsSync(dir) ? readdirSync(dir).sort() : [];
    const url = (f: string) => `/projects/${p.slug}/${f}`;
    const cover = files.find((f) => /^cover\./i.test(f) && image.test(f));
    return {
      ...p,
      placeholder: true,
      number: i + 1,
      cover: cover && url(cover),
      gallery: files.filter((f) => /^\d+/.test(f) && image.test(f)).map(url),
      film: files.includes("film.mp4") ? url("film.mp4") : undefined,
    };
  });
}
