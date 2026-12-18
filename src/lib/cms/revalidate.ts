import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";

export const TAGS = ["cms:projects", "cms:bts", "cms:services", "cms:showreel", "cms:team", "cms:settings"] as const;
export type Tag = (typeof TAGS)[number];

/**
 * After any change to live content. Expiring immediately (not stale-while-revalidate)
 * means the editor who pressed Publish sees the new page on the next load. The site is
 * small, so refreshing every page is cheap and avoids a stale page linking to a removed one.
 */
export function refreshSite(...tags: Tag[]) {
  for (const t of tags.length ? tags : TAGS) revalidateTag(t, { expire: 0 });
  revalidatePath("/", "layout");
}
