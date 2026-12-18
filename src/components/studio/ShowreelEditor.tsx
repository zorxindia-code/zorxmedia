"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { publishShowreelAction, resetShowreelAction, saveShowreelAction } from "@/app/admin/_actions/content";
import type { MediaItem } from "@/lib/cms/items";
import type { MediaRef, ShowreelContent } from "@/lib/cms/model";
import { MediaCache, MediaSlot, useMedia } from "./media";
import { SaveState } from "./ProjectEditor";
import { Button, fmtDate, useUi } from "./ui";
import { useDraft } from "./useDraft";
import { VersionsButton } from "./Versions";

type Data = { draft: ShowreelContent; rev: number; publishedRev: number | null; live: boolean; publishedAt: string | null; updatedAt: string; problems: string[] };
type Me = { role: "admin" | "editor"; canPublish: boolean };

export function ShowreelEditor(props: { data: Data; media: MediaItem[]; me: Me }) {
  return (
    <MediaCache initial={props.media}>
      <Editor {...props} />
    </MediaCache>
  );
}

function Preview({ value, ratio, label }: { value: MediaRef | null; ratio: string; label: string }) {
  const { get } = useMedia();
  const item = value ? get(value.id) : undefined;
  return (
    <figure className="zs-reel-preview" style={{ aspectRatio: ratio }}>
      {item?.view && item.kind === "video" ? (
        <video src={item.view} poster={item.poster ?? undefined} muted loop autoPlay playsInline preload="metadata" />
      ) : (
        <span className="zs-small zs-muted">{value ? "File not ready" : `Built-in ${label}`}</span>
      )}
    </figure>
  );
}

function Editor({ data, me }: { data: Data; me: Me }) {
  const router = useRouter();
  const { toast, confirm } = useUi();
  const [busy, setBusy] = useState<string | null>(null);
  const [problems, setProblems] = useState(data.problems);
  const draft = useDraft("showreel", data.draft, data.rev, data.updatedAt, async (v, rev) => {
    const r = await saveShowreelAction(v, rev);
    if (!r.ok) return r;
    setProblems(r.problems);
    return { ok: true, rev: r.rev, savedAt: r.savedAt };
  });
  const s = draft.value;
  const set = <K extends keyof ShowreelContent>(k: K, v: ShowreelContent[K]) => draft.setValue((d) => ({ ...d, [k]: v }));
  const changed = data.live && data.publishedRev !== draft.rev();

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
          <h1>Showreel</h1>
          <p>Swap the videos the homepage plays. The BEYOND THE FRAMES opening, the H that becomes the reel, the expansion and the turn to portrait all stay exactly as they are; only the films change.</p>
          <div className="zs-actions" style={{ marginTop: "0.5rem" }}>
            {data.live ? <span className={`zs-badge ${changed ? "is-changed" : "is-live"}`}>{changed ? "Unpublished changes" : "Live"}</span> : <span className="zs-badge">Built-in showreel live</span>}
            <SaveState status={draft.status} savedAt={draft.savedAt} error={draft.error} />
          </div>
        </div>
        <div className="zs-actions">
          <a className="zs-btn" href="/" target="_blank" rel="noopener">
            View homepage ↗
          </a>
          {me.canPublish && (
            <Button
              tone="primary"
              busy={busy === "publish"}
              disabled={problems.length > 0}
              onClick={async () => {
                if (await confirm({ title: "Publish the showreel?", body: <p>The homepage starts playing these videos straight away.</p>, confirm: "Publish" }))
                  run("publish", publishShowreelAction, "Published. The homepage plays the new showreel.");
              }}
            >
              Publish
            </Button>
          )}
        </div>
      </div>

      {problems.length > 0 && (
        <div className="zs-note is-error" role="alert" style={{ display: "grid", marginBottom: "1rem" }}>
          {problems.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      )}

      <div className="zs-split">
        <div className="zs-grid">
          <section className="zs-card zs-grid">
            <h2>Landscape showreel</h2>
            <p className="zs-small zs-muted">Plays inside the H, then fills the three-panel frame. It must be 1644 × 960 or exactly that shape (about 12:7), H.264 MP4. The three panels are cut from this one video, so edit them side by side into a single file.</p>
            <Preview value={s.wide} ratio="1644 / 960" label="landscape reel" />
            <MediaSlot label="Video" value={s.wide} onChange={(v) => set("wide", v)} accept="video" folder="Showreel" altField={false} />
          </section>
          <section className="zs-card zs-grid">
            <h2>Portrait showreel</h2>
            <p className="zs-small zs-muted">The 9:16 reel the frame turns into beside the studio introduction. Vertical 9:16, H.264 MP4.</p>
            <div style={{ maxWidth: 220 }}>
              <Preview value={s.tall} ratio="9 / 16" label="portrait reel" />
            </div>
            <MediaSlot label="Video" value={s.tall} onChange={(v) => set("tall", v)} accept="video" folder="Showreel" altField={false} />
          </section>
          <section className="zs-card zs-grid">
            <h2>Full-screen film</h2>
            <p className="zs-small zs-muted">Opens with sound from “Play with sound”. Any shape. Empty uses the portrait reel.</p>
            <MediaSlot label="Video" value={s.film} onChange={(v) => set("film", v)} accept="video" folder="Showreel" altField={false} />
          </section>
        </div>
        <aside className="zs-sticky zs-card zs-grid">
          <h2>Publishing</h2>
          <p className="zs-small zs-muted">{data.publishedAt ? `Last published ${fmtDate(data.publishedAt)}.` : "The homepage plays the built-in showreel until you publish."} An empty slot keeps its built-in video.</p>
          <p className="zs-small zs-muted">Videos are cached for a long time once live, so replace a reel by uploading a new file rather than re-using an old name.</p>
          <VersionsButton entity="showreel" id="showreel" onRestored={() => window.location.reload()} />
          {me.role === "admin" && data.live && (
            <Button
              small
              tone="danger"
              busy={busy === "reset"}
              onClick={async () => {
                if (await confirm({ title: "Go back to the built-in showreel?", body: <p>The homepage plays the original ZORX showreel again. Your draft here is kept.</p>, confirm: "Reset", danger: true }))
                  run("reset", resetShowreelAction, "The homepage plays the built-in showreel again.");
              }}
            >
              Reset to built-in showreel
            </Button>
          )}
        </aside>
      </div>
    </div>
  );
}
