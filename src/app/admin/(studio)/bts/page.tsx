import { BtsList } from "@/components/studio/BtsEditor";
import { NewBtsButton } from "@/components/studio/NewButtons";
import { requirePage } from "@/lib/cms/auth";
import { storageConfigured } from "@/lib/cms/env";
import { mediaItems } from "@/lib/cms/items";
import { listBts } from "@/lib/cms/repo/content";

export const metadata = { title: "Behind the scenes" };

export default async function Bts() {
  const me = await requirePage();
  const [items, trash] = await Promise.all([listBts(), me.role === "admin" ? listBts({ trash: true }) : []]);
  const covers = storageConfigured() ? await mediaItems([...items, ...trash].map((b) => b.draft.cover?.id ?? b.draft.media[0]?.id).filter(Boolean) as string[]) : [];
  const thumb = new Map(covers.map((c) => [c.id, c.thumb]));
  const row = (b: (typeof items)[number]) => ({
    id: b._id,
    title: b.draft.title,
    status: b.status,
    changed: b.status === "published" && b.publishedRev !== b.rev,
    count: b.draft.media.length,
    linked: Boolean(b.draft.projectId),
    thumb: thumb.get(b.draft.cover?.id ?? b.draft.media[0]?.id ?? "") ?? null,
  });
  return (
    <>
      <div className="zs-head">
        <div>
          <h1>Behind the scenes</h1>
          <p>Stories from the set, shown on the public Behind the Scenes page in this order. A story can belong to a project or stand alone.</p>
        </div>
        <NewBtsButton />
      </div>
      <BtsList rows={items.map(row)} trash={trash.map(row)} me={{ role: me.role, canPublish: me.canPublish }} />
    </>
  );
}
