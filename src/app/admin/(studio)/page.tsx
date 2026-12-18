import Link from "next/link";
import { NewBtsButton, NewProjectButton } from "@/components/studio/NewButtons";
import { Empty } from "@/components/studio/ui";
import { requirePage } from "@/lib/cms/auth";
import { collections } from "@/lib/cms/db";
import { storageConfigured } from "@/lib/cms/env";
import { toItems } from "@/lib/cms/items";
import { getFeatured, recentActivity } from "@/lib/cms/repo/content";

export const metadata = { title: "Overview" };

const when = (d: Date) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(d);

export default async function Overview({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requirePage();
  const { denied } = await searchParams;
  const projects = await collections.projects();
  const [live, drafts, changed, featured, activity, uploads] = await Promise.all([
    projects.countDocuments({ status: "published", deletedAt: null }),
    projects.countDocuments({ status: "draft", deletedAt: null }),
    projects.countDocuments({ status: "published", deletedAt: null, $expr: { $ne: ["$rev", "$publishedRev"] } }),
    getFeatured(),
    recentActivity(10),
    (await collections.media()).find({ status: "ready" }).sort({ createdAt: -1 }).limit(8).toArray(),
  ]);
  const recent = storageConfigured() ? await toItems(uploads) : [];
  const stats = [
    { n: live, label: "Published projects", href: "/admin/projects?status=published" },
    { n: drafts, label: "Drafts", href: "/admin/projects?status=draft" },
    { n: changed, label: "Live, with unpublished changes", href: "/admin/projects?status=changed" },
    { n: `${featured.length}/4`, label: "Featured on the homepage", href: "/admin/featured" },
  ];
  return (
    <>
      <div className="zs-head">
        <div>
          <h1>Hello, {user.name.split(" ")[0]}</h1>
          <p>Upload a client project, check it in preview, then publish it. The website updates by itself.</p>
        </div>
        <div className="zs-actions">
          <NewProjectButton />
          <NewBtsButton />
          <Link className="zs-btn" href="/admin/media">
            Upload media
          </Link>
        </div>
      </div>
      {denied && <p className="zs-note is-warn" style={{ marginBottom: "1rem" }}>That page needs administrator access.</p>}
      <div className="zs-grid is-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="zs-card zs-stat">
            <b>{s.n}</b>
            <span>{s.label}</span>
          </Link>
        ))}
      </div>
      <div className="zs-grid is-2" style={{ marginTop: "1rem" }}>
        <section className="zs-card">
          <h2>Recent uploads</h2>
          <p className="zs-sub">The newest files in the media library.</p>
          {recent.length ? (
            <div className="zs-thumbs">
              {recent.map((m) => (
                <Link key={m.id} href={`/admin/media?q=${encodeURIComponent(m.filename)}`} className="zs-thumb" title={m.filename}>
                  
                  <img src={m.thumb ?? undefined} alt={m.filename} />
                </Link>
              ))}
            </div>
          ) : (
            <Empty title="No uploads yet" action={<Link className="zs-btn is-small" href="/admin/media">Go to the media library</Link>} />
          )}
        </section>
        <section className="zs-card">
          <h2>Activity</h2>
          <p className="zs-sub">Who changed what, most recent first.</p>
          {activity.length ? (
            <table className="zs-table">
              <tbody>
                {activity.map((a) => (
                  <tr key={a._id}>
                    <td className="zs-small">
                      <strong>{a.userName}</strong> {a.action} <span className="zs-muted">{a.label}</span>
                    </td>
                    <td className="zs-small zs-muted" style={{ whiteSpace: "nowrap", textAlign: "right" }}>
                      {when(a.at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty title="Nothing yet" />
          )}
        </section>
      </div>
    </>
  );
}
