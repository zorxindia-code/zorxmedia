import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectEditor } from "@/components/studio/ProjectEditor";
import { requirePage } from "@/lib/cms/auth";
import { storageConfigured } from "@/lib/cms/env";
import { mediaItems } from "@/lib/cms/items";
import { collectIds } from "@/lib/cms/media";
import { getFeatured, listCategories } from "@/lib/cms/repo/content";
import { getProject, listProjects } from "@/lib/cms/repo/projects";

export const metadata = { title: "Edit project" };

export default async function EditProject({ params }: { params: Promise<{ id: string }> }) {
  const me = await requirePage();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const doc = await getProject(id);
  if (!doc || doc.deletedAt) notFound();
  const [all, featured, categories, media] = await Promise.all([
    listProjects(),
    getFeatured(),
    listCategories(),
    storageConfigured() ? mediaItems(collectIds(doc.draft)) : [],
  ]);
  const live = all.filter((p) => p.status === "published");
  const number = doc.status === "published" ? live.findIndex((p) => p._id === id) + 1 : all.findIndex((p) => p._id === id) + 1;
  return (
    <>
      <p className="zs-small" style={{ marginBottom: "0.75rem" }}>
        <Link href="/admin/projects" className="zs-muted">
          ← All projects
        </Link>
      </p>
      <ProjectEditor
        data={{
          id,
          number,
          status: doc.status,
          placeholder: doc.placeholder,
          draft: doc.draft,
          rev: doc.rev,
          publishedRev: doc.publishedRev,
          publishedSlug: doc.publishedSlug,
          publishedAt: doc.publishedAt?.toISOString() ?? null,
          updatedAt: doc.updatedAt.toISOString(),
        }}
        media={media}
        categories={categories.map((c) => c.name)}
        featured={featured}
        me={{ role: me.role, canPublish: me.canPublish }}
      />
    </>
  );
}
