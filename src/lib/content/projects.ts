import "server-only";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { Clip, ProjectExtras } from "@/lib/cms/view";
import { projects, type Project } from "./site";

/**
 * Reads each project's media off disk, so dropping files in replaces the numbered placeholder:
 *   public/projects/<slug>/cover.webp       card, hero, related, next and previous
 *   public/projects/<slug>/01.webp, 02...   gallery
 *   public/projects/<slug>/film.mp4         adds the Play button
 * Any of webp, avif, jpg, jpeg or png. Read at build time.
 *
 * A project carrying `detail` in site.ts is real work: it is indexed, listed in the sitemap and
 * shown as a case study. One without it is a sample, and stays out of both.
 */
/** Built-in projects and Content Studio projects share this shape; the studio fills the extras. */
export type ProjectEntry = Project & ProjectExtras & { number: number; cover?: string; gallery: string[]; film?: string };

const image = /\.(webp|avif|jpe?g|png)$/i;

export function getProjects(): ProjectEntry[] {
  return projects.map((p, i) => {
    const { detail, ...base } = p;
    const dir = join(process.cwd(), "public", "projects", p.slug);
    const files = existsSync(dir) ? readdirSync(dir).sort() : [];
    const url = (f: string) => `/projects/${p.slug}/${f}`;
    const cover = files.find((f) => /^cover\./i.test(f) && image.test(f));
    const film = files.includes("film.mp4") ? url("film.mp4") : undefined;
    // Gives the player the film's real shape, so a 4:3 or portrait cut is not opened as 16:10.
    const mainVideo: Clip | undefined =
      detail && film
        ? { src: film, poster: null, width: detail.film.width, height: detail.film.height, duration: detail.film.duration, alt: "", caption: "" }
        : undefined;
    return {
      ...base,
      placeholder: !detail,
      number: i + 1,
      cover: cover && url(cover),
      gallery: files.filter((f) => /^\d+/.test(f) && image.test(f)).map(url),
      film,
      mainVideo,
      ...(detail && {
        categories: detail.categories,
        client: detail.client,
        location: detail.location,
        approach: detail.approach,
        deliverables: detail.deliverables,
        seo: { title: detail.seoTitle, description: detail.seoDescription, image: (cover && url(cover)) ?? null, noindex: false },
      }),
    };
  });
}
