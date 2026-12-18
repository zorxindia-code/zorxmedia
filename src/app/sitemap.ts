import type { MetadataRoute } from "next";
import { btsView, siteProjects } from "@/lib/cms/public";
import { services, SITE } from "@/lib/content/site";

/** Samples and projects marked "no index" are left out on purpose; see work/[slug]/page.tsx. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/work", "/about", "/contact", ...services.map((s) => `/services/${s.slug}`)].map((path) => ({ url: SITE + path }));
  const projects = (await siteProjects())
    .filter((p) => p.placeholder === false && !p.seo?.noindex)
    .map((p) => ({ url: `${SITE}/work/${p.slug}`, ...(p.updatedAt && { lastModified: p.updatedAt }) }));
  const bts = (await btsView()).length ? [{ url: `${SITE}/bts` }] : [];
  return [...pages, ...projects, ...bts];
}
