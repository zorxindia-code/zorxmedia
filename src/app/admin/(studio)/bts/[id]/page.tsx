import Link from "next/link";
import { notFound } from "next/navigation";
import { BtsEditor } from "@/components/studio/BtsEditor";
import { requirePage } from "@/lib/cms/auth";
import { storageConfigured } from "@/lib/cms/env";
import { mediaItems } from "@/lib/cms/items";
import { collectIds } from "@/lib/cms/media";
import { getBts, listCategories } from "@/lib/cms/repo/content";
import { listProjects } from "@/lib/cms/repo/projects";

export const metadata = { title: "Edit behind-the-scenes story" };

export default async function EditBts({ params }: { params: Promise<{ id: string }> }) {
  const me = await requirePage();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const doc = await getBts(id);
  if (!doc || doc.deletedAt) notFound();
  const [projects, categories] = await Promise.all([listProjects(), listCategories()]);
  const linked = projects.find((p) => p._id === doc.draft.projectId);
  // A linked project's own BTS files can be added here without uploading them again.
  const media = storageConfigured() ? await mediaItems([...collectIds(doc.draft), ...(linked ? collectIds(linked.draft.bts) : [])]) : [];
  return (
    <>
      <p className="zs-small" style={{ marginBottom: "0.75rem" }}>
        <Link href="/admin/bts" className="zs-muted">
          ← All stories
        </Link>
      </p>
      <BtsEditor
        data={{ id, status: doc.status, draft: doc.draft, rev: doc.rev, publishedRev: doc.publishedRev, publishedAt: doc.publishedAt?.toISOString() ?? null, updatedAt: doc.updatedAt.toISOString() }}
        media={media}
        projects={projects.map((p) => ({ id: p._id, title: p.draft.title, live: p.status === "published", bts: p.draft.bts.map((b) => b.id) }))}
        categories={categories.map((c) => c.name)}
        me={{ role: me.role, canPublish: me.canPublish }}
      />
    </>
  );
}
