import { FeaturedEditor } from "@/components/studio/FeaturedEditor";
import { requirePage } from "@/lib/cms/auth";
import { storageConfigured } from "@/lib/cms/env";
import { mediaItems } from "@/lib/cms/items";
import { getFeatured } from "@/lib/cms/repo/content";
import { listProjects } from "@/lib/cms/repo/projects";

export const metadata = { title: "Featured projects" };

export default async function Featured() {
  const me = await requirePage();
  const [all, featured] = await Promise.all([listProjects(), getFeatured()]);
  const live = all.filter((p) => p.status === "published");
  const covers = storageConfigured() ? await mediaItems(live.map((p) => p.published?.cover?.id ?? p.published?.mainVideo?.id).filter(Boolean) as string[]) : [];
  const thumb = new Map(covers.map((c) => [c.id, c.thumb]));
  return (
    <>
      <div className="zs-head">
        <div>
          <h1>Featured projects</h1>
          <p>The four projects in “Selected work” on the homepage. Only live projects can be chosen; if fewer than four are chosen, the next projects in order fill the gaps.</p>
        </div>
      </div>
      <FeaturedEditor
        canEdit={me.canPublish}
        initial={featured.filter((id) => live.some((p) => p._id === id))}
        projects={live.map((p, i) => ({
          id: p._id,
          title: p.published!.title,
          number: i + 1,
          thumb: thumb.get(p.published?.cover?.id ?? p.published?.mainVideo?.id ?? "") ?? null,
        }))}
      />
    </>
  );
}
