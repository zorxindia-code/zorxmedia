import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectView } from "@/components/work/ProjectView";
import { requirePage } from "@/lib/cms/auth";
import { siteProjects, toEntry, withSample } from "@/lib/cms/public";
import { loadResolver } from "@/lib/cms/resolve";
import { getProject, listProjects } from "@/lib/cms/repo/projects";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false, nocache: true } };

/**
 * The draft, exactly as the live page would show it, for signed-in team members only.
 * Files come from private storage through short-lived signed links.
 */
export default async function Preview({ params }: { params: Promise<{ id: string }> }) {
  await requirePage();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const doc = await getProject(id);
  if (!doc) notFound();
  const r = await loadResolver(doc.draft, "private");
  const order = (await listProjects()).filter((p) => p.status === "published" || p._id === id);
  const entry = withSample(toEntry(doc, doc.draft, Math.max(1, order.findIndex((p) => p._id === id) + 1), r), doc.sample);
  const all = (await siteProjects()).filter((p) => p.id !== id);
  const at = Math.min(all.length, order.findIndex((p) => p._id === id));
  return (
    <>
      <div className="zx-preview-bar" role="status">
        <strong>Preview</strong> · {doc.status === "published" ? "unpublished changes to a live project" : "this draft is not on the website"} ·{" "}
        <a href={`/admin/projects/${id}`}>Back to the editor</a>
      </div>
      <ProjectView project={entry} all={[...all.slice(0, at), entry, ...all.slice(at)]} />
    </>
  );
}
