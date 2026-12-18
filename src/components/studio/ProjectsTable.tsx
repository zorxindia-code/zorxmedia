"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  archiveProjectAction,
  deleteProjectAction,
  duplicateProjectAction,
  publishProjectAction,
  reorderProjectsAction,
  trashProjectAction,
  unarchiveProjectAction,
  unpublishProjectAction,
  untrashProjectAction,
} from "@/app/admin/_actions/projects";
import { SERVICES, serviceName, type Status } from "@/lib/cms/model";
import { Button, Empty, fmtDate, Icon, Menu, StatusBadge, useUi } from "./ui";
import { useSortable } from "./useSortable";

export type Row = {
  id: string;
  title: string;
  client: string;
  year: string;
  slug: string | null;
  status: Status;
  placeholder: boolean;
  changed: boolean;
  number: number | null;
  services: string[];
  categories: string[];
  updatedAt: string;
  thumb: string | null;
  featured: boolean;
};

type Me = { role: "admin" | "editor"; canPublish: boolean };

export function ProjectsTable({ rows, trash, categories, me, initialStatus }: { rows: Row[]; trash: Row[]; categories: string[]; me: Me; initialStatus: string }) {
  const router = useRouter();
  const { toast, confirm } = useUi();
  const [order, setOrder] = useState(rows);
  const [seen, setSeen] = useState(rows);
  if (seen !== rows) {
    setSeen(rows);
    setOrder(rows);
  }
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(initialStatus);
  const [service, setService] = useState("");
  const [category, setCategory] = useState("");
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return order.filter(
      (r) =>
        (!needle || `${r.title} ${r.client} ${r.year}`.toLowerCase().includes(needle)) &&
        (!status || (status === "changed" ? r.changed : r.status === status)) &&
        (!service || r.services.includes(service)) &&
        (!category || r.categories.includes(category)),
    );
  }, [order, q, status, service, category]);
  const canSort = me.canPublish && filtered.length === order.length;

  const sort = useSortable(order, async (next) => {
    const before = order;
    setOrder(next);
    const r = await reorderProjectsAction(next.map((x) => x.id));
    if (r.ok) {
      toast("Order saved. The website is updated.");
      router.refresh();
    } else {
      setOrder(before);
      toast(r.error, "error");
    }
  });

  const run = async (fn: () => Promise<{ ok: boolean; error?: string }>, done: string) => {
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (r.ok) {
      toast(done);
      router.refresh();
    } else toast(r.error ?? "That did not work.", "error");
  };

  return (
    <>
      <div className="zs-card" style={{ marginBottom: "1rem" }}>
        <div className="zs-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 11rem), 1fr))" }}>
          <input className="zs-input" type="search" placeholder="Search title, client or year" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search projects" />
          <select className="zs-select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
            <option value="">Every status</option>
            <option value="published">Live</option>
            <option value="changed">Live, with unpublished changes</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
          <select className="zs-select" value={service} onChange={(e) => setService(e.target.value)} aria-label="Service">
            <option value="">Every service</option>
            {SERVICES.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
          <select className="zs-select" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
            <option value="">Every category</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        {!canSort && me.canPublish && order.length > 1 && <p className="zs-small zs-muted" style={{ marginTop: "0.6rem" }}>Clear the search and filters to drag projects into a new order.</p>}
      </div>

      <div className="zs-card" style={{ padding: "0.25rem 0.75rem" }} aria-busy={busy}>
        {!filtered.length ? (
          <Empty title={order.length ? "No projects match" : "No projects yet"}>{order.length ? "Try a different search or filter." : "Create the first one with “New project”."}</Empty>
        ) : (
          <div className="zs-rows" {...sort.list}>
            {filtered.map((r) => (
              <div key={r.id} className="zs-row" data-sort-item>
                <button type="button" className="zs-handle" disabled={!canSort} {...(canSort ? sort.handle : {})}>
                  <Icon name="drag" />
                </button>
                <Link href={`/admin/projects/${r.id}`} className="zs-row__thumb" tabIndex={-1} aria-hidden>
                  
                  {r.thumb ? <img src={r.thumb} alt="" /> : r.number ? `P${String(r.number).padStart(2, "0")}` : "—"}
                </Link>
                <div style={{ minWidth: 0 }}>
                  <Link href={`/admin/projects/${r.id}`} className="zs-row__title" style={{ display: "block" }}>
                    {r.number ? <span className="zs-muted">Project {String(r.number).padStart(2, "0")} · </span> : null}
                    {r.title}
                  </Link>
                  <div className="zs-row__meta">
                    <StatusBadge status={r.status} changed={r.changed} placeholder={r.placeholder} />
                    {r.featured && <span className="zs-badge is-blue is-plain">★ Featured</span>}
                    {[r.client, r.year, r.services.map(serviceName).join(", ")].filter(Boolean).join(" · ")}
                    <span>Edited {fmtDate(r.updatedAt)}</span>
                  </div>
                </div>
                <div className="zs-actions">
                  <Link className="zs-btn is-small" href={`/admin/projects/${r.id}`}>
                    Edit
                  </Link>
                  <Menu>
                    {(close) => (
                      <>
                        <a href={`/preview/project/${r.id}`} target="_blank" rel="noopener" onClick={close}>
                          Preview
                        </a>
                        {r.slug && r.status === "published" && (
                          <a href={`/work/${r.slug}`} target="_blank" rel="noopener" onClick={close}>
                            View live page
                          </a>
                        )}
                        <button type="button" onClick={() => (close(), run(async () => {
                          const x = await duplicateProjectAction(r.id);
                          if (x.ok) router.push(`/admin/projects/${x.id}`);
                          return x;
                        }, "Copied."))}>
                          Duplicate
                        </button>
                        {me.canPublish && r.status !== "archived" && (r.status !== "published" || r.changed) && (
                          <button type="button" onClick={async () => {
                            close();
                            if (await confirm({ title: `Publish “${r.title}”?`, body: <p>It will be live on the website straight away.</p>, confirm: "Publish" }))
                              run(() => publishProjectAction(r.id), "Published.");
                          }}>
                            {r.status === "published" ? "Publish changes" : "Publish"}
                          </button>
                        )}
                        {me.canPublish && r.status === "published" && (
                          <button type="button" onClick={async () => {
                            close();
                            if (await confirm({ title: `Unpublish “${r.title}”?`, body: <p>It disappears from the website and stays here as a draft.</p>, confirm: "Unpublish", danger: true }))
                              run(() => unpublishProjectAction(r.id), "Unpublished.");
                          }}>
                            Unpublish
                          </button>
                        )}
                        {me.role === "admin" && (
                          <>
                            {r.status === "archived" ? (
                              <button type="button" onClick={() => (close(), run(() => unarchiveProjectAction(r.id), "Restored as a draft."))}>
                                Restore from archive
                              </button>
                            ) : (
                              <button type="button" onClick={async () => {
                                close();
                                if (await confirm({ title: `Archive “${r.title}”?`, body: <p>It leaves the website. You can restore it later.</p>, confirm: "Archive" })) run(() => archiveProjectAction(r.id), "Archived.");
                              }}>
                                Archive
                              </button>
                            )}
                            <button type="button" className="is-danger" onClick={async () => {
                              close();
                              if (await confirm({ title: `Move “${r.title}” to the trash?`, body: <p>It leaves the website. It can be restored from the trash below.</p>, confirm: "Move to trash", danger: true }))
                                run(() => trashProjectAction(r.id), "Moved to trash.");
                            }}>
                              Move to trash
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </Menu>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {trash.length > 0 && (
        <details className="zs-card" style={{ marginTop: "1rem" }}>
          <summary>
            <strong>Trash</strong> <span className="zs-muted">({trash.length})</span>
          </summary>
          <table className="zs-table" style={{ marginTop: "0.75rem" }}>
            <tbody>
              {trash.map((r) => (
                <tr key={r.id}>
                  <td>
                    <strong>{r.title}</strong>
                    <div className="zs-small zs-muted">Edited {fmtDate(r.updatedAt)}</div>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <span className="zs-actions" style={{ justifyContent: "flex-end" }}>
                      <Button small onClick={() => run(() => untrashProjectAction(r.id), "Restored. It is archived; restore it from the archive to edit.")}>
                        Restore
                      </Button>
                      <Button
                        small
                        tone="danger"
                        onClick={async () => {
                          if (await confirm({ title: `Delete “${r.title}” for good?`, body: <p>The project and its version history are removed permanently. Its files stay in the media library.</p>, confirm: "Delete permanently", danger: true }))
                            run(() => deleteProjectAction(r.id), "Deleted permanently.");
                        }}
                      >
                        Delete permanently
                      </Button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </>
  );
}
