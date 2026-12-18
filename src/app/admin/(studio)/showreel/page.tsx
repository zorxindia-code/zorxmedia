import { ShowreelEditor } from "@/components/studio/ShowreelEditor";
import { requirePage } from "@/lib/cms/auth";
import { storageConfigured } from "@/lib/cms/env";
import { mediaItems } from "@/lib/cms/items";
import { collectIds } from "@/lib/cms/media";
import { checkShowreel, getShowreel } from "@/lib/cms/repo/content";

export const metadata = { title: "Showreel" };

export default async function Showreel() {
  const me = await requirePage();
  const doc = await getShowreel();
  const [media, problems] = await Promise.all([storageConfigured() ? mediaItems(collectIds(doc.draft)) : [], checkShowreel(doc.draft)]);
  return (
    <ShowreelEditor
      data={{ draft: doc.draft, rev: doc.rev, publishedRev: doc.publishedRev, live: Boolean(doc.published), publishedAt: doc.publishedAt?.toISOString() ?? null, updatedAt: doc.updatedAt.toISOString(), problems }}
      media={media}
      me={{ role: me.role, canPublish: me.canPublish }}
    />
  );
}
