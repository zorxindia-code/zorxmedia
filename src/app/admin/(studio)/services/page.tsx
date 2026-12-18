import Link from "next/link";
import { requirePage } from "@/lib/cms/auth";
import { getService } from "@/lib/cms/repo/content";
import { services } from "@/lib/content/site";

export const metadata = { title: "Services" };

export default async function Services() {
  await requirePage();
  const docs = await Promise.all(services.map((s) => getService(s.slug)));
  return (
    <>
      <div className="zs-head">
        <div>
          <h1>Services</h1>
          <p>Pictures, film and text for the four service pages. Their layouts and animations stay as designed; only the media and description change. Live projects appear on each page automatically.</p>
        </div>
      </div>
      <div className="zs-grid is-2">
        {services.map((s, i) => {
          const d = docs[i]!;
          const state = !d.published ? "Built-in media" : d.publishedRev !== d.rev ? "Live, with unpublished changes" : "Studio media live";
          return (
            <Link key={s.slug} href={`/admin/services/${s.slug}`} className="zs-card zs-grid">
              <h2>{s.name}</h2>
              <p className="zs-muted">{s.line}</p>
              <span className={`zs-badge ${d.published ? (d.publishedRev !== d.rev ? "is-changed" : "is-live") : ""}`}>{state}</span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
