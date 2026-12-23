import "server-only";
import { unstable_cache } from "next/cache";
import { getProjects as staticProjects, type ProjectEntry } from "@/lib/content/projects";
import { featured } from "@/lib/content/site";
import { collections } from "./db";
import { dbConfigured } from "./env";
import type { ProjectContent } from "./model";
import { loadResolver, type Resolver } from "./resolve";
import type { ProjectDoc } from "./types";
import type { BlockView, BtsView, ServiceView, Shown, ShowreelView, TeamView } from "./view";

/**
 * Everything the public site reads from the Content Studio. Only published content,
 * only files already in the public bucket. Without a database, or before the first
 * migration, every function returns null and pages keep their built-in content.
 */

export function toEntry(p: Pick<ProjectDoc, "_id" | "placeholder" | "publishedAt" | "updatedAt">, c: ProjectContent, number: number, r: Resolver): ProjectEntry {
  const shownAll = (refs: Parameters<Resolver["shown"]>[0][]) => refs.map((x) => r.shown(x)).filter(Boolean) as Shown[];
  const blocks: BlockView[] = c.blocks
    .map((b) => ({ id: b.id, type: b.type, items: shownAll(b.items) }))
    .filter((b) => b.items.length);
  const main = r.clip(c.mainVideo);
  const cover = r.pic(c.cover) ?? main?.poster ?? undefined;
  return {
    slug: c.slug,
    title: c.title,
    services: c.services,
    text: c.summary,
    number,
    gallery: [],
    film: main?.src,
    id: p._id,
    placeholder: p.placeholder,
    client: c.client,
    year: c.year,
    location: c.location,
    categories: c.categories,
    requirements: c.requirements,
    approach: c.approach,
    deliverables: c.deliverables,
    coverPic: cover,
    mobileCoverPic: r.pic(c.mobileCover) ?? undefined,
    mainVideo: main ?? undefined,
    highlight: r.clip(c.highlight) ?? undefined,
    blocks,
    reels: c.reels.map((x) => r.clip(x)).filter((x) => x !== null),
    extraVideos: c.videos.map((x) => r.clip(x)).filter((x) => x !== null),
    bts: shownAll(c.bts),
    seo: { title: c.seo.title, description: c.seo.description, image: r.pic(c.seo.image)?.src ?? cover?.src ?? null, noindex: c.seo.noindex || p.placeholder },
    publishedAt: p.publishedAt?.toISOString() ?? null,
    updatedAt: p.updatedAt?.toISOString() ?? null,
  };
}

/**
 * An imported sample keeps the pictures bundled with the site until the studio gives it
 * its own, so the Work page looks the same before and after the migration.
 */
export function withSample(entry: ProjectEntry, sample: string | null | undefined): ProjectEntry {
  const s = sample ? staticProjects().find((x) => x.slug === sample) : undefined;
  if (!s) return entry;
  return {
    ...entry,
    cover: entry.coverPic ? undefined : s.cover,
    gallery: entry.blocks?.length ? [] : s.gallery,
    film: entry.film ?? s.film,
    text: entry.text || s.text,
  };
}

const readProjects = unstable_cache(
  async (): Promise<ProjectEntry[] | null> => {
    const col = await collections.projects();
    if (!(await col.countDocuments({}))) return null;
    const docs = await col.find({ status: "published", deletedAt: null, published: { $ne: null } }).sort({ order: 1, createdAt: 1 }).toArray();
    const r = await loadResolver(docs.map((d) => d.published), "public");
    return docs.map((d, i) => withSample(toEntry(d, d.published!, i + 1, r), d.sample));
  },
  ["cms-projects-v2"],
  { tags: ["cms:projects"] },
);

/** All live projects, in display order, numbered 01, 02... Falls back to the built-in samples. */
export async function siteProjects(): Promise<ProjectEntry[]> {
  if (!dbConfigured()) return staticProjects();
  return (await readProjects()) ?? staticProjects();
}

/** The old address of a project whose address changed. */
export const redirectFor = unstable_cache(
  async (slug: string): Promise<string | null> => {
    if (!dbConfigured()) return null;
    const r = await (await collections.redirects()).findOne({ _id: slug });
    if (!r) return null;
    const p = await (await collections.projects()).findOne({ _id: r.projectId, status: "published" }, { projection: { publishedSlug: 1 } });
    return p?.publishedSlug ?? null;
  },
  ["cms-redirect-v1"],
  { tags: ["cms:projects"] },
);

const readFeatured = unstable_cache(
  async () => (await (await collections.settings()).findOne({ _id: "site" }))?.featured ?? [],
  ["cms-featured-v1"],
  { tags: ["cms:settings", "cms:projects"] },
);

/** Up to four projects for the homepage: the chosen ones first, then the next in order. */
export async function featuredProjects(): Promise<ProjectEntry[]> {
  const all = await siteProjects();
  // Without a database the homepage four come from site.ts, not from the top of /work.
  if (!dbConfigured()) {
    const picked = featured.map((slug) => all.find((p) => p.slug === slug)).filter((p): p is ProjectEntry => Boolean(p));
    return [...picked, ...all.filter((p) => !picked.includes(p))].slice(0, 4);
  }
  const ids = await readFeatured();
  const chosen = ids.map((id) => all.find((p) => p.id === id)).filter((p): p is ProjectEntry => Boolean(p));
  return [...chosen, ...all.filter((p) => !chosen.includes(p))].slice(0, 4);
}

export const serviceView = unstable_cache(
  async (slug: string): Promise<ServiceView | null> => {
    if (!dbConfigured()) return null;
    const doc = await (await collections.services()).findOne({ _id: slug });
    if (!doc?.published) return null;
    const c = doc.published;
    const r = await loadResolver(c, "public");
    return {
      cover: r.shown(c.cover),
      description: c.description || null,
      gallery: c.gallery.map((g) => r.pic(g)).filter((p) => p !== null),
      promo: r.clip(c.promo),
      related: c.related,
    };
  },
  ["cms-service-v1"],
  { tags: ["cms:services"] },
);

export const showreelView = unstable_cache(
  async (): Promise<ShowreelView | null> => {
    if (!dbConfigured()) return null;
    const doc = await (await collections.showreel()).findOne({ _id: "showreel" });
    if (!doc?.published) return null;
    const c = doc.published;
    const r = await loadResolver(c, "public");
    return { wide: r.clip(c.wide), tall: r.clip(c.tall), film: r.clip(c.film) ?? r.clip(c.tall) };
  },
  ["cms-showreel-v1"],
  { tags: ["cms:showreel"] },
);

export const teamView = unstable_cache(
  async (): Promise<TeamView[]> => {
    if (!dbConfigured()) return [];
    const docs = await (await collections.team()).find({ visible: true }).sort({ order: 1 }).toArray();
    const r = await loadResolver(docs.map((d) => d.photo), "public");
    return docs.map((d) => ({ id: d._id, name: d.name, role: d.role, bio: d.bio, photo: r.pic(d.photo), links: d.links }));
  },
  ["cms-team-v1"],
  { tags: ["cms:team"] },
);

export const btsView = unstable_cache(
  async (): Promise<BtsView[]> => {
    if (!dbConfigured()) return [];
    const docs = await (await collections.bts()).find({ status: "published", deletedAt: null, published: { $ne: null } }).sort({ order: 1 }).toArray();
    const r = await loadResolver(docs.map((d) => d.published), "public");
    const linked = docs.map((d) => d.published!.projectId).filter(Boolean) as string[];
    const projects = linked.length
      ? await (await collections.projects()).find({ _id: { $in: linked }, status: "published" }, { projection: { publishedSlug: 1, "published.title": 1 } }).toArray()
      : [];
    return docs.map((d) => {
      const c = d.published!;
      const p = projects.find((x) => x._id === c.projectId);
      const media = c.media.map((m) => r.shown(m)).filter((m): m is Shown => m !== null);
      return {
        id: d._id,
        title: c.title,
        description: c.description,
        category: c.category,
        cover: r.shown(c.cover) ?? media[0] ?? null,
        media,
        project: p?.publishedSlug && p.published ? { slug: p.publishedSlug, title: p.published.title } : null,
      };
    });
  },
  ["cms-bts-v1"],
  { tags: ["cms:bts", "cms:projects"] },
);
