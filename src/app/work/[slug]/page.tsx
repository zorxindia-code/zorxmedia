import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ProjectView } from "@/components/work/ProjectView";
import { redirectFor, siteProjects } from "@/lib/cms/public";
import { SITE } from "@/lib/content/site";

type Props = { params: Promise<{ slug: string }> };

// Projects published in the Content Studio appear without a new deploy.
export const dynamicParams = true;
export const generateStaticParams = async () => (await siteProjects()).map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = (await siteProjects()).find((x) => x.slug === slug);
  if (!p) return {};
  const title = p.seo?.title || p.title;
  const description = p.seo?.description || p.text || undefined;
  const image = p.seo?.image ?? undefined;
  return {
    title,
    description,
    alternates: { canonical: `/work/${p.slug}` },
    openGraph: { title, description, url: `/work/${p.slug}`, type: "article", ...(image && { images: [{ url: image }] }) },
    twitter: { card: "summary_large_image", title, description, ...(image && { images: [image] }) },
    // Samples, not client work: kept out of search results until real projects replace them.
    robots: p.placeholder !== false || p.seo?.noindex ? { index: false, follow: true } : undefined,
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const all = await siteProjects();
  const project = all.find((p) => p.slug === slug);
  if (!project) {
    const moved = await redirectFor(slug);
    if (moved) permanentRedirect(`/work/${moved}`);
    notFound();
  }
  const ld = project.placeholder === false && {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.title,
    description: project.seo?.description || project.text,
    url: `${SITE}/work/${project.slug}`,
    ...(project.seo?.image && { image: project.seo.image }),
    ...(project.client && { sourceOrganization: project.client }),
    ...(project.year && { dateCreated: project.year }),
    ...(project.categories?.length && { keywords: project.categories.join(", ") }),
    creator: { "@id": `${SITE}/#organization` },
  };
  return (
    <>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />}
      <ProjectView project={project} all={all} />
    </>
  );
}
