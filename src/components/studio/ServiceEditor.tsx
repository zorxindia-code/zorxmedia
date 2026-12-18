"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { publishServiceAction, resetServiceAction, saveServiceAction } from "@/app/admin/_actions/content";
import type { MediaItem } from "@/lib/cms/items";
import type { ServiceContent } from "@/lib/cms/model";
import { MediaCache, MediaList, MediaSlot } from "./media";
import { SaveState } from "./ProjectEditor";
import { Button, Field, fmtDate, useUi } from "./ui";
import { useDraft } from "./useDraft";
import { VersionsButton } from "./Versions";

type Data = { slug: string; name: string; statement: string; does: string[]; draft: ServiceContent; rev: number; publishedRev: number | null; live: boolean; publishedAt: string | null; updatedAt: string };
type Me = { role: "admin" | "editor"; canPublish: boolean };

export function ServiceEditor(props: { data: Data; media: MediaItem[]; projects: { id: string; title: string; matches: boolean }[]; me: Me }) {
  return (
    <MediaCache initial={props.media}>
      <Editor {...props} />
    </MediaCache>
  );
}

function Editor({ data, projects, me }: { data: Data; projects: { id: string; title: string; matches: boolean }[]; me: Me }) {
  const router = useRouter();
  const { toast, confirm } = useUi();
  const [busy, setBusy] = useState<string | null>(null);
  const draft = useDraft(`service:${data.slug}`, data.draft, data.rev, data.updatedAt, async (v, rev) => {
    const r = await saveServiceAction(data.slug, v, rev);
    return r.ok ? { ok: true, rev: r.rev, savedAt: r.savedAt } : r;
  });
  const s = draft.value;
  const set = <K extends keyof ServiceContent>(k: K, v: ServiceContent[K]) => draft.setValue((d) => ({ ...d, [k]: v }));
  const folder = `Service: ${data.name}`;

  const run = async (label: string, fn: () => Promise<{ ok: boolean; error?: string }>, done: string) => {
    if (!(await draft.flush())) return toast("Save the latest changes first.", "error");
    setBusy(label);
    const r = await fn();
    setBusy(null);
    if (r.ok) {
      toast(done);
      router.refresh();
    } else toast(r.error ?? "That did not work.", "error");
  };

  return (
    <div>
      <div className="zs-head">
        <div>
          <h1>{data.name}</h1>
          <div className="zs-actions" style={{ marginTop: "0.5rem" }}>
            {data.live ? <span className={`zs-badge ${data.publishedRev !== draft.rev() ? "is-changed" : "is-live"}`}>{data.publishedRev !== draft.rev() ? "Unpublished changes" : "Live"}</span> : <span className="zs-badge">Built-in media live</span>}
            <SaveState status={draft.status} savedAt={draft.savedAt} error={draft.error} />
          </div>
        </div>
        <div className="zs-actions">
          <a className="zs-btn" href={`/services/${data.slug}`} target="_blank" rel="noopener">
            View live page ↗
          </a>
          {me.canPublish && (
            <Button tone="primary" busy={busy === "publish"} onClick={() => run("publish", () => publishServiceAction(data.slug), "Published. The service page is updated.")}>
              Publish
            </Button>
          )}
        </div>
      </div>
      <div className="zs-split">
        <div className="zs-card zs-grid">
          <MediaSlot label="Cover picture or video" hint="Fills the gap in the headline, then grows to full screen. Empty keeps the built-in picture." value={s.cover} onChange={(v) => set("cover", v)} accept="any" folder={folder} />
          <Field label="Description" hint="Empty keeps the built-in text.">
            <textarea className="zs-textarea" value={s.description} placeholder={data.statement} maxLength={600} onChange={(e) => set("description", e.target.value)} />
          </Field>
          <MediaList
            label="“What we do” pictures"
            hint={`Shown in order beside: ${data.does.join(", ")}. Empty places keep the built-in pictures.`}
            value={s.gallery}
            onChange={(v) => set("gallery", v.slice(0, 12))}
            accept="image"
            folder={folder}
          />
          <MediaSlot label="Promotional video (optional)" hint="Adds a “Watch” button under the description." value={s.promo} onChange={(v) => set("promo", v)} accept="video" folder={folder} altField={false} />
          <div className="zs-field">
            <span>Projects shown on this page</span>
            <small className="zs-muted">Chosen projects come first; live projects with this service fill the rest (three in total).</small>
            <div className="zs-chips">
              {projects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="zs-chip"
                  aria-pressed={s.related.includes(p.id)}
                  disabled={!s.related.includes(p.id) && s.related.length >= 3}
                  onClick={() => set("related", s.related.includes(p.id) ? s.related.filter((x) => x !== p.id) : [...s.related, p.id])}
                >
                  {p.title}
                  {p.matches ? "" : " (other service)"}
                </button>
              ))}
              {!projects.length && <span className="zs-small zs-muted">No live projects yet.</span>}
            </div>
          </div>
        </div>
        <aside className="zs-sticky zs-card zs-grid">
          <h2>Publishing</h2>
          <p className="zs-small zs-muted">{data.publishedAt ? `Last published ${fmtDate(data.publishedAt)}.` : "The page uses its built-in media until you publish."}</p>
          <VersionsButton entity="service" id={data.slug} onRestored={() => window.location.reload()} />
          {me.role === "admin" && data.live && (
            <Button
              small
              tone="danger"
              busy={busy === "reset"}
              onClick={async () => {
                if (await confirm({ title: "Go back to the built-in media?", body: <p>The live page returns to its original pictures and text. Your draft here is kept.</p>, confirm: "Reset", danger: true }))
                  run("reset", () => resetServiceAction(data.slug), "The page uses its built-in media again.");
              }}
            >
              Reset to built-in media
            </Button>
          )}
        </aside>
      </div>
    </div>
  );
}
