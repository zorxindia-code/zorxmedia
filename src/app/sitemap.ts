import type { MetadataRoute } from "next";
import { services, SITE } from "@/lib/content/site";

/** Sample projects are left out on purpose; see work/[slug]/page.tsx. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/work", "/about", "/contact", ...services.map((s) => `/services/${s.slug}`)].map((path) => ({ url: SITE + path }));
}
