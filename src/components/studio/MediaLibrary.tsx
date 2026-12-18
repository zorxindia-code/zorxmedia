"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { cleanupAction, deleteMediaAction, libraryAction, replaceMediaAction, updateMediaAction } from "@/app/admin/_actions/media";
import type { MediaItem } from "@/lib/cms/items";
import { MediaCache, Tile } from "./media";
import { Button, Dialog, Empty, Field, Spinner, fmtBytes, fmtDate, fmtTime, useUi } from "./ui";
import { Uploader } from "./Uploader";

type Page = { items: MediaItem[]; total: number; page: number; pages: number; folders: string[] };

export function MediaLibrary({ isAdmin }: { isAdmin: boolean }) {
  return (
    <MediaCache initial={[]}>
      <Library isAdmin={isAdmin} />
    </MediaCache>
  );
}

function Library({ isAdmin }: { isAdmin: boolean }) {
  const { toast, confirm } = useUi();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"" | "image" | "video">("");
  const [folder, setFolder] = useState("");
  const [unused, setUnused] = useState(false);
  const [page, setPage] = useState(0);
  const [data, setData] = useState<Page | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<MediaItem | null>(null);
  const [uploadFolder, setUploadFolder] = useState("");
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let stale = false;
    const t = setTimeout(async () => {
      const r = await libraryAction({ q, kind, folder, unused, page, withUsage: true });
      if (stale) return;
      if (r.ok) {
        setData(r);
        setError(null);
      } else setError(r.error);
    }, 250);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [q, kind, folder, unused, page, tick]);

  return (
    <>
      <div className="zs-head">
        <div>
          <h1>Media library</h1>
          <p>Every photo and video, uploaded once and used anywhere. Files stay private until the page that uses them is published.</p>
        </div>
        {isAdmin && (
          <Button
            onClick={async () => {
              if (!(await confirm({ title: "Clean up storage?", body: <p>Removes uploads that were started but never finished more than a day ago, and takes files no live page uses out of public view. Nothing in use is touched.</p>, confirm: "Clean up" }))) return;
              const r = await cleanupAction();
              if (r.ok) toast(`Done: ${r.abandoned} unfinished upload${r.abandoned === 1 ? "" : "s"} removed, ${r.unpublished} file${r.unpublished === 1 ? "" : "s"} made private.`);
              else toast(r.error, "error");
              reload();
            }}
          >
            Clean up storage
          </Button>
        )}
      </div>

      <section className="zs-card zs-grid" style={{ marginBottom: "1.25rem" }}>
        <div className="zs-filters" style={{ marginBottom: 0 }}>
          <strong>Upload</strong>
          <input className="zs-input" placeholder="Folder for these files (optional), e.g. client name" value={uploadFolder} maxLength={80} onChange={(e) => setUploadFolder(e.target.value)} aria-label="Folder for new uploads" />
        </div>
        <Uploader folder={uploadFolder.trim() || null} onDone={reload} />
      </section>

      <div className="zs-filters" role="search">
        <input className="zs-input" type="search" placeholder="Search by name, alt text, caption or folder" value={q} onChange={(e) => (setQ(e.target.value), setPage(0))} aria-label="Search media" />
        <select className="zs-select" style={{ width: "auto" }} value={kind} onChange={(e) => (setKind(e.target.value as typeof kind), setPage(0))} aria-label="Type">
          <option value="">Photos and videos</option>
          <option value="image">Photos</option>
          <option value="video">Videos</option>
        </select>
        <select className="zs-select" style={{ width: "auto" }} value={folder} onChange={(e) => (setFolder(e.target.value), setPage(0))} aria-label="Folder">
          <option value="">All folders</option>
          {data?.folders.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
        <label className="zs-check">
          <input type="checkbox" checked={unused} onChange={(e) => (setUnused(e.target.checked), setPage(0))} /> Not used anywhere
        </label>
      </div>

      {error ? (
        <div className="zs-note is-error">{error}</div>
      ) : !data ? (
        <Spinner />
      ) : !data.items.length ? (
        <Empty title={q || kind || folder || unused ? "Nothing matches" : "No files yet"}>{q || kind || folder || unused ? "Try a different search or filter." : "Drop photos and videos above to start the library."}</Empty>
      ) : (
        <>
          <p className="zs-small zs-muted" style={{ marginBottom: "0.75rem" }}>
            {data.total} file{data.total === 1 ? "" : "s"}
          </p>
          <div className="zs-lib">
            {data.items.map((m) => (
              <Tile key={m.id} item={m} onClick={() => setOpen(m)} />
            ))}
          </div>
          {data.pages > 1 && (
            <div className="zs-actions" style={{ justifyContent: "center", marginTop: "1rem" }}>
              <Button small disabled={page === 0} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <span className="zs-small">
                Page {page + 1} of {data.pages}
              </span>
              <Button small disabled={page + 1 >= data.pages} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      )}

      {open && <Detail key={open.id} item={open} folders={data?.folders ?? []} onClose={() => setOpen(null)} onChanged={reload} />}
    </>
  );
}

function Detail({ item, folders, onClose, onChanged }: { item: MediaItem; folders: string[]; onClose: () => void; onChanged: () => void }) {
  const { toast, confirm } = useUi();
  const [alt, setAlt] = useState(item.alt);
  const [caption, setCaption] = useState(item.caption);
  const [folder, setFolder] = useState(item.folder ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const [replacing, setReplacing] = useState(false);
  const usage = item.usage ?? [];
  const dirty = alt !== item.alt || caption !== item.caption || folder !== (item.folder ?? "");

  const save = async () => {
    setBusy("save");
    const r = await updateMediaAction(item.id, { alt, caption, folder: folder || null });
    setBusy(null);
    if (r.ok) {
      toast("Saved.");
      onChanged();
      onClose();
    } else toast(r.error, "error");
  };

  return (
    <Dialog
      open
      wide
      onClose={onClose}
      title={item.filename}
      footer={
        <>
          <Button
            tone="danger"
            busy={busy === "delete"}
            disabled={usage.length > 0}
            title={usage.length ? "Remove it from the pages below first" : undefined}
            onClick={async () => {
              if (!(await confirm({ title: "Delete this file?", body: <p>{item.filename} is removed from storage for good.</p>, confirm: "Delete", danger: true }))) return;
              setBusy("delete");
              const r = await deleteMediaAction(item.id);
              setBusy(null);
              if (r.ok) {
                toast("Deleted.");
                onChanged();
                onClose();
              } else toast(r.error, "error");
            }}
          >
            Delete
          </Button>
          <span style={{ flex: 1 }} />
          <Button onClick={onClose}>Close</Button>
          <Button tone="primary" busy={busy === "save"} disabled={!dirty} onClick={save}>
            Save
          </Button>
        </>
      }
    >
      <div className="zs-detail">
        <div className="zs-detail__view">
          {item.kind === "video" ? (
            item.view ? <video src={item.view} poster={item.poster ?? undefined} controls playsInline preload="metadata" /> : <span className="zs-muted">Not ready</span>
          ) : item.view || item.thumb ? (
            <img src={item.view ?? item.thumb ?? ""} alt={item.alt} />
          ) : null}
        </div>
        <div className="zs-grid">
          <dl className="zs-dl">
            <dt>Type</dt>
            <dd>{item.kind === "video" ? `Video, ${fmtTime(item.duration)}` : "Photo"}</dd>
            <dt>Size</dt>
            <dd>
              {item.width} × {item.height} · {fmtBytes(item.size)}
            </dd>
            <dt>Added</dt>
            <dd>{fmtDate(item.createdAt)}</dd>
            <dt>On the site</dt>
            <dd>{item.live ? "Public (used on a live page)" : "Private"}</dd>
          </dl>
          {item.kind === "video" && !item.webReady && <div className="zs-note is-warn">This video is not H.264 MP4, so not every browser can play it. Export it again as H.264 MP4 before using it on a live page.</div>}
          {item.kind === "video" && item.webReady && item.faststart === false && <div className="zs-note is-warn">This MP4 is not set for fast start, so it may take longer to begin playing. Export with “Web optimised” or “Fast start” on for the best result.</div>}
          {item.kind === "image" && (
            <Field label="Alt text" hint="Describes the picture for people who cannot see it, and for search engines.">
              <input className="zs-input" value={alt} maxLength={300} onChange={(e) => setAlt(e.target.value)} />
            </Field>
          )}
          <Field label="Caption">
            <input className="zs-input" value={caption} maxLength={300} onChange={(e) => setCaption(e.target.value)} />
          </Field>
          <Field label="Folder">
            <input className="zs-input" value={folder} maxLength={80} list="zs-folders" onChange={(e) => setFolder(e.target.value)} />
            <datalist id="zs-folders">
              {folders.map((f) => (
                <option key={f} value={f} />
              ))}
            </datalist>
          </Field>
          <div className="zs-field">
            <span>Used in</span>
            {usage.length ? (
              <ul className="zs-small" style={{ margin: 0, paddingLeft: "1.1rem" }}>
                {usage.map((u) => (
                  <li key={u.href + u.label}>
                    <Link href={u.href}>{u.label}</Link> {u.live ? "(live)" : "(draft)"}
                  </li>
                ))}
              </ul>
            ) : (
              <small className="zs-muted">Not used anywhere yet.</small>
            )}
          </div>
          {usage.length > 0 && (
            <div className="zs-field">
              <span>Replace everywhere</span>
              <small className="zs-muted">Upload a new {item.kind === "video" ? "video" : "photo"}; every draft using this one switches to it. Live pages change when they are next published.</small>
              {replacing ? (
                <Uploader
                  compact
                  folder={item.folder}
                  accept={item.kind === "video" ? "video/mp4,video/quicktime,.mov" : "image/jpeg,image/png,image/webp"}
                  onDone={async (next) => {
                    const r = await replaceMediaAction(item.id, next.id);
                    if (r.ok) {
                      toast(`Replaced in ${r.changed} draft${r.changed === 1 ? "" : "s"}. Publish them to update the site.`);
                      onChanged();
                      onClose();
                    } else toast(r.error, "error");
                  }}
                />
              ) : (
                <Button small icon="upload" onClick={() => setReplacing(true)}>
                  Upload a replacement
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
