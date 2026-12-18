import Link from "next/link";
import { notFound } from "next/navigation";
import { ServiceEditor } from "@/components/studio/ServiceEditor";
import { requirePage } from "@/lib/cms/auth";
import { storageConfigured } from "@/lib/cms/env";
import { mediaItems } from "@/lib/cms/items";
import { collectIds } from "@/lib/cms/media";
import { getService } from "@/lib/cms/repo/content";
import { listProjects } from "@/lib/cms/repo/projects";
import { services } from "@/lib/content/site";

export const metadata = { title: "Edit service" };

export default async function EditService({ params }: { params: Promise<{ slug: string }> }) {
  const me = await requirePage();
  const { slug } = await params;
  const service = services.find((s) => s.slug === slug);
  if (!service) notFound();
  const [doc, projects] = await Promise.all([getService(slug), listProjects()]);
  const media = storageConfigured() ? await mediaItems(collectIds(doc.draft)) : [];
  return (
    <>
      <p className="zs-small" style={{ marginBottom: "0.75rem" }}>
        <Link href="/admin/services" className="zs-muted">
          ← All services
        </Link>
      </p>
      <ServiceEditor
        data={{ slug, name: service.name, statement: service.statement, does: service.does.map((d) => d.name), draft: doc.draft, rev: doc.rev, publishedRev: doc.publishedRev, live: Boolean(doc.published), publishedAt: doc.publishedAt?.toISOString() ?? null, updatedAt: doc.updatedAt.toISOString() }}
        media={media}
        projects={projects.filter((p) => p.status === "published").map((p) => ({ id: p._id, title: p.published!.title, matches: p.published!.services.includes(slug as never) }))}
        me={{ role: me.role, canPublish: me.canPublish }}
      />
    </>
  );
}
