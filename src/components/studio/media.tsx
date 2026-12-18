"use client";

import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { libraryAction } from "@/app/admin/_actions/media";
import type { MediaItem } from "@/lib/cms/items";
import type { MediaRef } from "@/lib/cms/model";
import { Uploader } from "./Uploader";
import { Button, Dialog, Empty, fmtTime, Icon, Spinner } from "./ui";
import { useSortable } from "./useSortable";

// ---------------------------------------------------------------- cache of files the page knows about

const Cache = createContext<{ get: (id: string) => MediaItem | undefined; put: (items: MediaItem[]) => void }>({ get: () => undefined, put: () => {} });
export const useMedia = () => use(Cache);

export function MediaCache({ initial, children }: { initial: MediaItem[]; children: ReactNode }) {
  const [map, setMap] = useState(() => new Map(initial.map((i) => [i.id, i])));
  const put = useCallback((items: MediaItem[]) => setMap((m) => new Map([...m, ...items.map((i) => [i.id, i] as const)])), []);
  const value = useMemo(() => ({ get: (id: string) => map.get(id), put }), [map, put]);
  return <Cache value={value}>{children}</Cache>;
}

export type Accept = "image" | "video" | "any";
const fits = (item: MediaItem, accept: Accept) => accept === "any" || item.kind === accept;

// ---------------------------------------------------------------- picker

export function MediaPicker({ open, onClose, onPick, accept = "any", multiple, folder, title }: { open: boolean; onClose: () => void; onPick: (items: MediaItem[]) => void; accept?: Accept; multiple?: boolean; folder?: string | null; title?: string }) {
  const { put } = useMedia();
  const [tab, setTab] = useState<"library" | "upload">("library");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<{ items: MediaItem[]; pages: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chosen, setChosen] = useState<MediaItem[]>([]);
  const [uploaded, setUploaded] = useState<MediaItem[]>([]);

  useEffect(() => {
    if (!open || tab !== "library") return;
    let live = true;
    const t = setTimeout(async () => {
      const r = await libraryAction({ q, kind: accept === "any" ? "" : accept, page });
      if (!live) return;
      if (r.ok) {
        setData(r);
        setError(null);
        put(r.items);
      } else setError(r.error);
    }, 200);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [open, tab, q, page, accept, put]);

  const reset = () => {
    setChosen([]);
    setUploaded([]);
    setTab("library");
  };
  const finish = (items: MediaItem[]) => {
    if (items.length) onPick(items);
    reset();
    onClose();
  };
  const toggle = (item: MediaItem) => {
    if (!multiple) return finish([item]);
    setChosen((c) => (c.some((x) => x.id === item.id) ? c.filter((x) => x.id !== item.id) : [...c, item]));
  };

  return (
    <Dialog
      open={open}
      onClose={() => (reset(), onClose())}
      wide
      title={title ?? (multiple ? "Choose files" : accept === "video" ? "Choose a video" : accept === "image" ? "Choose a picture" : "Choose a file")}
      footer={
        multiple || tab === "upload" ? (
          <>
            <span className="zs-muted zs-small" style={{ marginRight: "auto" }}>
              {tab === "upload" ? `${uploaded.length} uploaded` : `${chosen.length} selected`}
            </span>
            <Button onClick={() => (reset(), onClose())}>Cancel</Button>
            <Button tone="primary" disabled={tab === "upload" ? !uploaded.length : !chosen.length} onClick={() => finish(tab === "upload" ? (multiple ? uploaded : uploaded.slice(-1)) : chosen)}>
              {tab === "upload" ? (multiple ? "Use uploaded files" : "Use this file") : "Add selected"}
            </Button>
          </>
        ) : undefined
      }
    >
      <div className="zs-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "library"} onClick={() => setTab("library")}>
          Media library
        </button>
        <button type="button" role="tab" aria-selected={tab === "upload"} onClick={() => setTab("upload")}>
          Upload new
        </button>
      </div>
      {tab === "upload" ? (
        <Uploader
          folder={folder}
          accept={accept === "image" ? "image/jpeg,image/png,image/webp" : accept === "video" ? "video/mp4,video/quicktime,.mov" : undefined}
          onDone={(item) => {
            put([item]);
            if (fits(item, accept)) setUploaded((u) => [...u, item]);
          }}
        />
      ) : (
        <>
          <input className="zs-input" type="search" placeholder="Search by file name, alt text, caption or folder" value={q} onChange={(e) => (setQ(e.target.value), setPage(0))} style={{ marginBottom: "1rem" }} />
          {error && <p className="zs-note is-error">{error}</p>}
          {!data && !error && <Spinner />}
          {data && !data.items.length && <Empty title="Nothing here yet">Upload files in the “Upload new” tab.</Empty>}
          {data && data.items.length > 0 && (
            <div className="zs-lib">
              {data.items.map((item) => (
                <Tile key={item.id} item={item} pressed={chosen.some((c) => c.id === item.id)} onClick={() => toggle(item)} />
              ))}
            </div>
          )}
          {data && data.pages > 1 && (
            <div className="zs-actions" style={{ justifyContent: "center", marginTop: "1rem" }}>
              <Button small disabled={page === 0} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <span className="zs-small zs-muted">
                Page {page + 1} of {data.pages}
              </span>
              <Button small disabled={page + 1 >= data.pages} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </Dialog>
  );
}

export function Tile({ item, pressed, onClick }: { item: MediaItem; pressed?: boolean; onClick?: () => void }) {
  return (
    <button type="button" className="zs-tile" aria-pressed={pressed} onClick={onClick} title={item.filename}>
      <span className="zs-tile__img">
        
        {item.thumb && <img src={item.thumb} alt="" loading="lazy" />}
        <span className="zs-tile__kind">{item.kind === "video" ? `Video ${fmtTime(item.duration)}` : "Photo"}</span>
        {pressed && <span className="zs-tile__tick">✓</span>}
      </span>
      <span className="zs-tile__name">{item.filename}</span>
      <span className="zs-tile__meta">
        {item.width} × {item.height}
        {item.kind === "video" && !item.webReady ? " · not web-ready" : ""}
      </span>
    </button>
  );
}

// ---------------------------------------------------------------- one file

export function MediaSlot({ label, hint, value, onChange, accept = "image", folder, altField = true }: { label: string; hint?: string; value: MediaRef | null; onChange: (v: MediaRef | null) => void; accept?: Accept; folder?: string | null; altField?: boolean }) {
  const { get } = useMedia();
  const [open, setOpen] = useState(false);
  const item = value ? get(value.id) : undefined;
  return (
    <div className="zs-field">
      <span>{label}</span>
      <div className="zs-slot">
        <div className="zs-slot__img">
          
          {item?.thumb ? <img src={item.thumb} alt="" /> : value ? "Missing file" : accept === "video" ? "No video" : "No picture"}
        </div>
        <div className="zs-slot__body">
          {item ? (
            <>
              <span className="zs-slot__name">{item.filename}</span>
              <span className="zs-small zs-muted">
                {item.width} × {item.height}
                {item.kind === "video" && ` · ${fmtTime(item.duration)}`}
                {item.kind === "video" && !item.webReady && <strong style={{ color: "var(--zs-red)" }}> · cannot be published: upload an H.264 MP4</strong>}
              </span>
              {altField && (
                <input
                  className="zs-input"
                  placeholder={item.alt ? `Alt text (default: ${item.alt})` : "Alt text: describe what is in the picture"}
                  value={value?.alt ?? ""}
                  onChange={(e) => onChange({ ...value!, alt: e.target.value })}
                  aria-label={`${label}: alt text`}
                />
              )}
            </>
          ) : (
            hint && <span className="zs-small zs-muted">{hint}</span>
          )}
          <div className="zs-actions">
            <Button small onClick={() => setOpen(true)}>
              {value ? "Replace" : "Choose"}
            </Button>
            {value && (
              <Button small tone="ghost" onClick={() => onChange(null)}>
                Remove
              </Button>
            )}
          </div>
        </div>
      </div>
      <MediaPicker open={open} onClose={() => setOpen(false)} accept={accept} folder={folder} onPick={([m]) => m && onChange({ id: m.id })} />
    </div>
  );
}

// ---------------------------------------------------------------- many files, in order

export function MediaList({ label, hint, value, onChange, accept = "any", folder }: { label: string; hint?: string; value: MediaRef[]; onChange: (v: MediaRef[]) => void; accept?: Accept; folder?: string | null }) {
  const { get } = useMedia();
  const [open, setOpen] = useState(false);
  const sort = useSortable(value, onChange);
  return (
    <div className="zs-field">
      <span>{label}</span>
      {hint && <small className="zs-muted">{hint}</small>}
      {value.length > 0 && (
        <div className="zs-thumbs" {...sort.list}>
          {value.map((ref, i) => {
            const item = get(ref.id);
            return (
              <div key={ref.id + i} className="zs-thumb" data-sort-item>
                
                <img src={item?.thumb ?? undefined} alt={item?.filename ?? "Missing file"} />
                <div className="zs-thumb__bar">
                  <button type="button" className="zs-handle" {...sort.handle}>
                    <Icon name="drag" />
                  </button>
                  <span className="zs-small zs-muted">{item?.kind === "video" ? fmtTime(item.duration) : ""}</span>
                  <Button small tone="ghost" icon="x" aria-label={`Remove ${item?.filename ?? "file"}`} onClick={() => onChange(value.filter((_, k) => k !== i))} />
                </div>
              </div>
            );
          })}
        </div>
      )}
      <div>
        <Button small icon="plus" onClick={() => setOpen(true)}>
          Add {accept === "video" ? "videos" : accept === "image" ? "pictures" : "photos or videos"}
        </Button>
      </div>
      <MediaPicker open={open} onClose={() => setOpen(false)} accept={accept} multiple folder={folder} onPick={(items) => onChange([...value, ...items.filter((m) => !value.some((v) => v.id === m.id)).map((m) => ({ id: m.id }))])} />
    </div>
  );
}
