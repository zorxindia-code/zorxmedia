"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { archiveBtsAction, deleteBtsAction, publishBtsAction, reorderBtsAction, restoreBtsAction, saveBtsAction, unpublishBtsAction } from "@/app/admin/_actions/content";
import type { MediaItem } from "@/lib/cms/items";
import type { BtsContent, Status } from "@/lib/cms/model";
import { MediaCache, MediaList, MediaSlot } from "./media";
import { SaveState } from "./ProjectEditor";
import { Button, Empty, Field, fmtDate, Icon, Menu, StatusBadge, useUi } from "./ui";
import { useDraft } from "./useDraft";
import { useSortable } from "./useSortable";
import { VersionsButton } from "./Versions";

type Me = { role: "admin" | "editor"; canPublish: boolean };
type Row = { id: string; title: string; status: Status; changed: boolean; count: number; linked: boolean; thumb: string | null };

export function BtsList({ rows, trash, me }: { rows: Row[]; trash: Row[]; me: Me }) {
  const router = useRouter();
  const { toast, confirm } = useUi();
  const [order, setOrder] = useState(rows);
  const [seen, setSeen] = useState(rows);
  if (seen !== rows) {
    setSeen(rows);
    setOrder(rows);
  }
  const sort = useSortable(order, async (next) => {
    const before = order;
    setOrder(next);
    const r = await reorderBtsAction(next.map((x) => x.id));
    if (r.ok) toast("Order saved.");
    else {
      setOrder(before);
      toast(r.error, "error");
    }
  });
  const run = async (fn: () => Promise<{ ok: boolean; error?: string }>, done: string) => {
    const r = await fn();
    if (r.ok) {
      toast(done);
      router.refresh();
    } else toast(r.error ?? "That did not work.", "error");
  };
  return (
    <>
      <div className="zs-card" style={{ padding: "0.25rem 0.75rem" }}>
        {!order.length ? (
          <Empty title="No stories yet">Create one, or open a project’s “Behind the scenes” tab and make a story from its files.</Empty>
        ) : (
          <div className="zs-rows" {...sort.list}>
            {order.map((r) => (
              <div key={r.id} className="zs-row" data-sort-item>
                <button type="button" className="zs-handle" disabled={!me.canPublish} {...(me.canPublish ? sort.handle : {})}>
                  <Icon name="drag" />
                </button>
                <span className="zs-row__thumb">{r.thumb && <img src={r.thumb} alt="" />}</span>
                <div style={{ minWidth: 0 }}>
                  <Link href={`/admin/bts/${r.id}`} className="zs-row__title" style={{ display: "block" }}>
                    {r.title}
                  </Link>
                  <div className="zs-row__meta">
                    <StatusBadge status={r.status} changed={r.changed} />
                    {r.count} file{r.count === 1 ? "" : "s"}
                    {r.linked && " · linked to a project"}
                  </div>
                </div>
                <div className="zs-actions">
                  <Link className="zs-btn is-small" href={`/admin/bts/${r.id}`}>
                    Edit
                  </Link>
                  {me.role === "admin" && (
                    <Menu>
                      {(close) => (
                        <>
                          {r.status === "archived" ? (
                            <button type="button" onClick={() => (close(), run(() => restoreBtsAction(r.id), "Restored as a draft."))}>
                              Restore from archive
                            </button>
                          ) : (
                            <button type="button" onClick={() => (close(), run(() => archiveBtsAction(r.id), "Archived."))}>
                              Archive
                            </button>
                          )}
                          <button type="button" className="is-danger" onClick={async () => {
                            close();
                            if (await confirm({ title: "Move to trash?", body: <p>It leaves the website. It can be restored from the trash.</p>, confirm: "Move to trash", danger: true }))
                              run(() => archiveBtsAction(r.id, true), "Moved to trash.");
                          }}>
                            Move to trash
                          </button>
                        </>
                      )}
                    </Menu>
                  )}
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
                  <td>{r.title}</td>
                  <td style={{ textAlign: "right" }}>
                    <span className="zs-actions" style={{ justifyContent: "flex-end" }}>
                      <Button small onClick={() => run(() => restoreBtsAction(r.id), "Restored as a draft.")}>
                        Restore
                      </Button>
                      <Button small tone="danger" onClick={async () => {
                        if (await confirm({ title: "Delete for good?", body: <p>The story is removed permanently. Its files stay in the media library.</p>, confirm: "Delete permanently", danger: true }))
                          run(() => deleteBtsAction(r.id), "Deleted.");
                      }}>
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

type Data = { id: string; status: Status; draft: BtsContent; rev: number; publishedRev: number | null; publishedAt: string | null; updatedAt: string };
type ProjectOption = { id: string; title: string; live: boolean; bts: string[] };

export function BtsEditor(props: { data: Data; media: MediaItem[]; projects: ProjectOption[]; categories: string[]; me: Me }) {
  return (
    <MediaCache initial={props.media}>
      <Editor {...props} />
    </MediaCache>
  );
}

function Editor({ data, projects, categories, me }: { data: Data; projects: ProjectOption[]; categories: string[]; me: Me }) {
  const router = useRouter();
  const { toast, confirm } = useUi();
  const [busy, setBusy] = useState(false);
  const draft = useDraft(`bts:${data.id}`, data.draft, data.rev, data.updatedAt, async (v, rev) => {
    const r = await saveBtsAction(data.id, v, rev);
    return r.ok ? { ok: true, rev: r.rev, savedAt: r.savedAt } : r;
  });
  const b = draft.value;
  const set = <K extends keyof BtsContent>(k: K, v: BtsContent[K]) => draft.setValue((d) => ({ ...d, [k]: v }));
  const live = data.status === "published";
  const linked = projects.find((p) => p.id === b.projectId);
  const unused = linked?.bts.filter((id) => !b.media.some((m) => m.id === id)) ?? [];

  const act = async (fn: () => Promise<{ ok: boolean; error?: string }>, done: string) => {
    if (!(await draft.flush())) return toast("Save the latest changes first.", "error");
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (r.ok) {
      toast(done);
      router.refresh();
    } else toast(r.error ?? "That did not work.", "error");
  };

  return (
    <div>
      <div className="zs-head">
        <div>
          <h1>{b.title || "Untitled"}</h1>
          <div className="zs-actions" style={{ marginTop: "0.5rem" }}>
            <StatusBadge status={data.status} changed={live && data.publishedRev !== draft.rev()} />
            <SaveState status={draft.status} savedAt={draft.savedAt} error={draft.error} />
          </div>
        </div>
        <div className="zs-actions">
          {live && me.canPublish && (
            <Button
              onClick={async () => {
                if (await confirm({ title: "Unpublish this story?", body: <p>It leaves the Behind the Scenes page at once.</p>, confirm: "Unpublish", danger: true }))
                  act(() => unpublishBtsAction(data.id), "Unpublished.");
              }}
            >
              Unpublish
            </Button>
          )}
          {me.canPublish && (
            <Button tone="primary" busy={busy} disabled={!b.media.length && !b.cover} onClick={() => act(() => publishBtsAction(data.id), "Published.")}>
              {live ? "Publish changes" : "Publish"}
            </Button>
          )}
        </div>
      </div>
      <div className="zs-split">
        <div className="zs-card zs-grid">
          <Field label="Title">
            <input className="zs-input" value={b.title} maxLength={120} onChange={(e) => set("title", e.target.value)} />
          </Field>
          <Field label="Description (optional)">
            <textarea className="zs-textarea" value={b.description} maxLength={1200} onChange={(e) => set("description", e.target.value)} />
          </Field>
          <div className="zs-grid is-2">
            <Field label="Category">
              <select className="zs-select" value={b.category} onChange={(e) => set("category", e.target.value)}>
                <option value="">None</option>
                {[...new Set([...categories, b.category].filter(Boolean))].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Client project (optional)" hint="Links the story to the project page.">
              <select className="zs-select" value={b.projectId ?? ""} onChange={(e) => set("projectId", e.target.value || null)}>
                <option value="">Not linked</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                    {p.live ? "" : " (not live)"}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          {unused.length > 0 && (
            <p className="zs-note">
              <span>
                {linked?.title} has {unused.length} behind-the-scenes file{unused.length === 1 ? "" : "s"} not in this story yet.
              </span>
              <Button small onClick={() => set("media", [...b.media, ...unused.map((id) => ({ id }))])}>
                Add them
              </Button>
            </p>
          )}
          <MediaSlot label="Cover (optional)" hint="The first file is used if this is empty." value={b.cover} onChange={(v) => set("cover", v)} accept="any" folder={linked?.title ?? "Behind the scenes"} />
          <MediaList label="Photos and videos" hint="Landscape and vertical videos both work." value={b.media} onChange={(v) => set("media", v)} folder={linked?.title ?? "Behind the scenes"} />
        </div>
        <aside className="zs-sticky zs-card zs-grid">
          <h2>Publishing</h2>
          <p className="zs-small zs-muted">{data.publishedAt ? `Last published ${fmtDate(data.publishedAt)}.` : "Never published."}</p>
          {live && (
            <a href="/bts" target="_blank" rel="noopener" className="zs-btn is-small">
              View the live page ↗
            </a>
          )}
          <VersionsButton entity="bts" id={data.id} onRestored={() => window.location.reload()} />
        </aside>
      </div>
    </div>
  );
}
