import { NewProjectButton } from "@/components/studio/NewButtons";
import { ProjectsTable, type Row } from "@/components/studio/ProjectsTable";
import { requirePage } from "@/lib/cms/auth";
import { storageConfigured } from "@/lib/cms/env";
import { mediaItems } from "@/lib/cms/items";
import { getFeatured, listCategories } from "@/lib/cms/repo/content";
import { hasUnpublishedChanges, listProjects } from "@/lib/cms/repo/projects";
import type { ProjectDoc } from "@/lib/cms/types";

export const metadata = { title: "Projects" };

export default async function Projects({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const me = await requirePage();
  const { status = "" } = await searchParams;
  const [active, trash, featured, categories] = await Promise.all([listProjects(), me.role === "admin" ? listProjects({ trash: true }) : [], getFeatured(), listCategories()]);
  const covers = storageConfigured() ? await mediaItems([...active, ...trash].map((p) => p.draft.cover?.id ?? p.draft.mainVideo?.id).filter(Boolean) as string[]) : [];
  const thumb = new Map(covers.map((c) => [c.id, c.thumb]));
  const live = active.filter((p) => p.status === "published");
  const row = (p: ProjectDoc): Row => ({
    id: p._id,
    title: p.draft.title,
    client: p.draft.client,
    year: p.draft.year,
    slug: p.publishedSlug,
    status: p.status,
    placeholder: p.placeholder,
    changed: hasUnpublishedChanges(p),
    number: p.status === "published" ? live.indexOf(p) + 1 : null,
    services: p.draft.services,
    categories: p.draft.categories,
    updatedAt: p.updatedAt.toISOString(),
    thumb: thumb.get(p.draft.cover?.id ?? p.draft.mainVideo?.id ?? "") ?? null,
    featured: featured.includes(p._id),
  });
  return (
    <>
      <div className="zs-head">
        <div>
          <h1>Projects</h1>
          <p>Drag to change the order on the website: project numbers follow it. Drafts and archived projects never appear publicly.</p>
        </div>
        <NewProjectButton />
      </div>
      <ProjectsTable rows={active.map(row)} trash={trash.map(row)} categories={categories.map((c) => c.name)} me={{ role: me.role, canPublish: me.canPublish }} initialStatus={status} />
    </>
  );
}
