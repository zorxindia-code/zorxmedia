"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createBtsAction, setFeaturedAction } from "@/app/admin/_actions/content";
import {
  archiveProjectAction,
  discardProjectAction,
  duplicateProjectAction,
  publishProjectAction,
  saveProjectAction,
  trashProjectAction,
  unpublishProjectAction,
} from "@/app/admin/_actions/projects";
import type { MediaItem } from "@/lib/cms/items";
import { SERVICES, slugify, type ProjectContent, type ServiceSlug, type Status } from "@/lib/cms/model";
import { GalleryBuilder } from "./GalleryBuilder";
import { MediaCache, MediaList, MediaSlot } from "./media";
import { Button, Field, fmtDate, Menu, Spinner, StatusBadge, useUi } from "./ui";
import { useDraft } from "./useDraft";
import { VersionsButton } from "./Versions";

export type ProjectEditorData = {
  id: string;
  number: number;
  status: Status;
  placeholder: boolean;
  draft: ProjectContent;
  rev: number;
  publishedRev: number | null;
  publishedSlug: string | null;
  publishedAt: string | null;
  updatedAt: string;
};

type Me = { role: "admin" | "editor"; canPublish: boolean };
const TABS = ["Details", "Media", "Gallery", "Behind the scenes", "SEO"] as const;

export function ProjectEditor(props: { data: ProjectEditorData; media: MediaItem[]; categories: string[]; featured: string[]; me: Me }) {
  return (
    <MediaCache initial={props.media}>
      <Editor {...props} />
    </MediaCache>
  );
}

function Editor({ data, categories, featured, me }: { data: ProjectEditorData; categories: string[]; featured: string[]; me: Me }) {
  const router = useRouter();
  const { toast, confirm } = useUi();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Details");
  const [busy, setBusy] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const [slugTouched, setSlugTouched] = useState(Boolean(data.publishedSlug) || data.draft.slug !== slugify(data.draft.title));
  const draft = useDraft(`project:${data.id}`, data.draft, data.rev, data.updatedAt, async (v, rev) => {
    const r = await saveProjectAction(data.id, v, rev);
    return r.ok ? { ok: true, rev: r.rev, savedAt: r.savedAt } : r;
  });
  const p = draft.value;
  const set = <K extends keyof ProjectContent>(k: K, v: ProjectContent[K]) => draft.setValue((d) => ({ ...d, [k]: v }));
  const folder = p.client || p.title;
  const live = data.status === "published";
  const changed = live && data.publishedRev !== draft.rev();
  const isFeatured = featured.includes(data.id);

  const missing = [
    !p.cover && !p.mainVideo && "a cover image",
    !p.services.length && "a service",
    !data.placeholder && !p.clientApproved && "client approval",
    !data.placeholder && !p.rightsConfirmed && "usage rights",
    p.blocks.some((b) => b.items.some((x) => !x)) && "the empty gallery slots",
  ].filter(Boolean) as string[];

  const refresh = () => startTransition(() => router.refresh());
  const run = async (label: string, fn: () => Promise<{ ok: boolean; error?: string }>, done: string) => {
    setBusy(label);
    const r = await fn();
    setBusy(null);
    if (r.ok) {
      toast(done);
      refresh();
    } else toast(r.error ?? "That did not work.", "error");
    return r.ok;
  };

  const publish = async () => {
    if (!(await draft.flush())) return toast("Save the latest changes first: " + (draft.error ?? ""), "error");
    const ok = await confirm({
      title: live ? "Publish these changes?" : "Publish this project?",
      body: <p>{live ? "The live project page will be replaced by this version straight away." : `“${p.title}” will appear on the Work page at zorxmedia.com/work/${p.slug}.`}</p>,
      confirm: "Publish",
    });
    if (ok) await run("publish", () => publishProjectAction(data.id), "Published. The website is updated.");
  };

  const preview = async () => {
    await draft.flush();
    window.open(`/preview/project/${data.id}`, "_blank", "noopener");
  };

  return (
    <div>
      <div className="zs-head">
        <div>
          <p className="zs-small zs-muted">Project {String(data.number).padStart(2, "0")}</p>
          <h1>{p.title || "Untitled project"}</h1>
          <div className="zs-actions" style={{ marginTop: "0.5rem" }}>
            <StatusBadge status={data.status} changed={changed} placeholder={data.placeholder} />
            <SaveState status={draft.status} savedAt={draft.savedAt} error={draft.error} />
          </div>
        </div>
        <div className="zs-actions">
          <Button icon="eye" onClick={preview}>
            Preview
          </Button>
          {me.canPublish && (
            <Button tone="primary" onClick={publish} busy={busy === "publish"} disabled={missing.length > 0}>
              {live ? "Publish changes" : "Publish"}
            </Button>
          )}
          <Menu>
            {(close) => (
              <>
                <button type="button" onClick={async () => (close(), await draft.flush(), run("dup", async () => {
                  const r = await duplicateProjectAction(data.id);
                  if (r.ok) router.push(`/admin/projects/${r.id}`);
                  return r;
                }, "Copied. You are now editing the copy."))}>
                  Duplicate
                </button>
                {changed && (
                  <button type="button" onClick={async () => {
                    close();
                    if (await confirm({ title: "Discard unpublished changes?", body: <p>The draft goes back to the live version. This cannot be undone.</p>, confirm: "Discard changes", danger: true }))
                      if (await run("discard", () => discardProjectAction(data.id), "Changes discarded.")) window.location.reload();
                  }}>
                    Discard unpublished changes
                  </button>
                )}
                {live && me.canPublish && (
                  <button type="button" onClick={async () => {
                    close();
                    if (await confirm({ title: "Unpublish this project?", body: <p>It disappears from the website at once. It stays here as a draft.</p>, confirm: "Unpublish", danger: true }))
                      await run("unpublish", () => unpublishProjectAction(data.id), "Unpublished.");
                  }}>
                    Unpublish
                  </button>
                )}
                {me.role === "admin" && (
                  <>
                    <button type="button" onClick={async () => {
                      close();
                      if (await confirm({ title: "Archive this project?", body: <p>It leaves the website and the main list. You can restore it from the archive.</p>, confirm: "Archive" }))
                        await run("archive", () => archiveProjectAction(data.id), "Archived.");
                    }}>
                      Archive
                    </button>
                    <button type="button" className="is-danger" onClick={async () => {
                      close();
                      if (await confirm({ title: "Move to trash?", body: <p>It leaves the website. You can restore it from the trash, or delete it permanently there.</p>, confirm: "Move to trash", danger: true }))
                        if (await run("trash", () => trashProjectAction(data.id), "Moved to trash.")) router.push("/admin/projects");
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

      {draft.backup && (
        <p className="zs-note is-warn" style={{ marginBottom: "1rem" }}>
          <span>Unsaved changes from {fmtDate(draft.backup.at)} were found in this browser.</span>
          <span className="zs-actions" style={{ marginLeft: "auto" }}>
            <Button small onClick={draft.restoreBackup}>Restore them</Button>
            <Button small tone="ghost" onClick={draft.dropBackup}>Discard</Button>
          </span>
        </p>
      )}

      <div className="zs-split">
        <div>
          <div className="zs-tabs" role="tablist">
            {TABS.map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
                {t}
              </button>
            ))}
          </div>

          {tab === "Details" && (
            <div className="zs-card zs-grid">
              <div className="zs-grid is-2">
                <Field label="Project title">
                  <input
                    className="zs-input"
                    value={p.title}
                    maxLength={120}
                    onChange={(e) => draft.setValue((d) => ({ ...d, title: e.target.value, ...(!slugTouched && { slug: slugify(e.target.value) }) }))}
                  />
                </Field>
                <Field label="Client name">
                  <input className="zs-input" value={p.client} maxLength={120} onChange={(e) => set("client", e.target.value)} />
                </Field>
              </div>
              <Field label="Web address" hint={data.publishedSlug && data.publishedSlug !== p.slug ? "Changing a live address: the old one will redirect here after you publish." : "Lowercase letters, numbers and hyphens."}>
                <div className="zs-prefix">
                  <span>zorxmedia.com/work/</span>
                  <input
                    value={p.slug}
                    maxLength={80}
                    onChange={(e) => (setSlugTouched(true), set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-")))}
                    onBlur={() => set("slug", slugify(p.slug) || slugify(p.title))}
                    aria-label="Web address"
                  />
                </div>
              </Field>
              <div className="zs-grid is-2">
                <Field label="Year">
                  <input className="zs-input" value={p.year} maxLength={10} inputMode="numeric" onChange={(e) => set("year", e.target.value)} />
                </Field>
                <Field label="Location">
                  <input className="zs-input" value={p.location} maxLength={120} placeholder="Dubai, UAE" onChange={(e) => set("location", e.target.value)} />
                </Field>
              </div>
              <Field label="Short description" hint="One or two sentences. Shown large at the top of the project page and used for search results.">
                <textarea className="zs-textarea" value={p.summary} maxLength={600} onChange={(e) => set("summary", e.target.value)} />
              </Field>
              <Field label="Client requirements" hint="What the client needed.">
                <textarea className="zs-textarea" value={p.requirements} maxLength={4000} onChange={(e) => set("requirements", e.target.value)} />
              </Field>
              <Field label="Creative approach" hint="How we made it, and why that way.">
                <textarea className="zs-textarea" value={p.approach} maxLength={4000} onChange={(e) => set("approach", e.target.value)} />
              </Field>
              <Field label="Final deliverables" hint="What was handed over, e.g. “1 brand film, 6 reels, 40 photos”.">
                <textarea className="zs-textarea" value={p.deliverables} maxLength={4000} onChange={(e) => set("deliverables", e.target.value)} />
              </Field>
              <div className="zs-field">
                <span>Services</span>
                <div className="zs-chips">
                  {SERVICES.map((s) => (
                    <button key={s.slug} type="button" className="zs-chip" aria-pressed={p.services.includes(s.slug)} onClick={() => set("services", toggle(p.services, s.slug) as ServiceSlug[])}>
                      {s.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="zs-field">
                <span>Categories</span>
                <div className="zs-chips">
                  {[...new Set([...categories, ...p.categories])].map((c) => (
                    <button key={c} type="button" className="zs-chip" aria-pressed={p.categories.includes(c)} onClick={() => set("categories", toggle(p.categories, c))}>
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "Media" && (
            <div className="zs-card zs-grid">
              <MediaSlot label="Cover image (landscape)" hint="Used on cards and at the top of the project page. 16:10 works best." value={p.cover} onChange={(v) => set("cover", v)} folder={folder} />
              <MediaSlot label="Mobile cover (optional)" hint="A portrait crop for phones." value={p.mobileCover} onChange={(v) => set("mobileCover", v)} folder={folder} />
              <MediaSlot label="Main project video (optional)" hint="Opens full screen with sound from the Play button." value={p.mainVideo} onChange={(v) => set("mainVideo", v)} accept="video" folder={folder} altField={false} />
              <MediaSlot label="Short highlight (optional)" hint="A few silent seconds that loop over the cover at the top of the page." value={p.highlight} onChange={(v) => set("highlight", v)} accept="video" folder={folder} altField={false} />
              <MediaList label="Vertical reels (9:16)" value={p.reels} onChange={(v) => set("reels", v)} accept="video" folder={folder} />
              <MediaList label="More project videos" value={p.videos} onChange={(v) => set("videos", v)} accept="video" folder={folder} />
            </div>
          )}

          {tab === "Gallery" && (
            <div className="zs-card">
              <GalleryBuilder value={p.blocks} onChange={(v) => set("blocks", v)} folder={folder} />
            </div>
          )}

          {tab === "Behind the scenes" && (
            <div className="zs-card zs-grid">
              <MediaList label="Behind-the-scenes photos and videos" hint="Shown in a strip near the end of the project page." value={p.bts} onChange={(v) => set("bts", v)} folder={folder} />
              {p.bts.length > 0 && (
                <div className="zs-note">
                  <span>Show these in the Behind the Scenes collection as well? A story is created from the same files; nothing is uploaded again.</span>
                  <Button
                    small
                    busy={busy === "bts"}
                    onClick={() =>
                      run("bts", async () => {
                        const r = await createBtsAction({ projectId: data.id, title: p.title, media: p.bts.map((b) => ({ id: b.id })) });
                        if (r.ok) router.push(`/admin/bts/${r.id}`);
                        return r;
                      }, "Story created.")
                    }
                  >
                    Create story
                  </Button>
                </div>
              )}
            </div>
          )}

          {tab === "SEO" && (
            <div className="zs-card zs-grid">
              <p className="zs-note">Leave these empty to use the title, short description and cover automatically.</p>
              <Field label="Search title" hint={`${(p.seo.title || p.title).length} of about 60 characters`}>
                <input className="zs-input" value={p.seo.title} placeholder={p.title} maxLength={70} onChange={(e) => set("seo", { ...p.seo, title: e.target.value })} />
              </Field>
              <Field label="Search description" hint={`${(p.seo.description || p.summary).length} of about 155 characters`}>
                <textarea className="zs-textarea" value={p.seo.description} placeholder={p.summary} maxLength={200} onChange={(e) => set("seo", { ...p.seo, description: e.target.value })} />
              </Field>
              <MediaSlot label="Sharing image (optional)" hint="Shown when the page is shared. The cover is used otherwise." value={p.seo.image} onChange={(v) => set("seo", { ...p.seo, image: v })} folder={folder} altField={false} />
              <label className="zs-check">
                <input type="checkbox" checked={p.seo.noindex} onChange={(e) => set("seo", { ...p.seo, noindex: e.target.checked })} />
                <span>
                  <strong>Hide from search engines</strong>
                  <br />
                  <span className="zs-small zs-muted">The page is still public, but Google is asked not to list it.</span>
                </span>
              </label>
              <div className="zs-card" style={{ background: "var(--zs-soft)" }}>
                <p className="zs-small zs-muted">Search result preview</p>
                <p style={{ color: "#1a0dab", fontSize: "1.1rem" }}>{(p.seo.title || p.title) + " | ZORX Media"}</p>
                <p className="zs-small" style={{ color: "#006621" }}>
                  www.zorxmedia.com/work/{p.slug}
                </p>
                <p className="zs-small">{(p.seo.description || p.summary || "Add a short description.").slice(0, 160)}</p>
              </div>
            </div>
          )}
        </div>

        <aside className="zs-sticky zs-grid">
          <div className="zs-card zs-grid">
            <h2>Publishing</h2>
            {data.placeholder ? (
              <p className="zs-note is-warn">This is a sample project. It stays out of search results. Replace its content, or archive it once real projects are live.</p>
            ) : (
              <>
                <label className="zs-check">
                  <input type="checkbox" checked={p.clientApproved} onChange={(e) => set("clientApproved", e.target.checked)} />
                  <span>The client has approved this project for our website.</span>
                </label>
                <label className="zs-check">
                  <input type="checkbox" checked={p.rightsConfirmed} onChange={(e) => set("rightsConfirmed", e.target.checked)} />
                  <span>We may use these photos, videos and music on the website.</span>
                </label>
              </>
            )}
            {missing.length > 0 ? (
              <p className="zs-note is-warn">Before publishing, add {missing.join(", ")}.</p>
            ) : (
              <p className="zs-note is-ok">Ready to publish.</p>
            )}
            {!me.canPublish && <p className="zs-small zs-muted">An administrator publishes your work. Use Preview to check it first.</p>}
            <p className="zs-small zs-muted">
              {data.publishedAt ? `Last published ${fmtDate(data.publishedAt)}.` : "Never published."}
              {live && (
                <>
                  {" "}
                  <a className="zs-link" href={`/work/${data.publishedSlug}`} target="_blank" rel="noopener" style={{ color: "var(--zs-blue)", fontWeight: 600 }}>
                    View live page ↗
                  </a>
                </>
              )}
            </p>
            {me.canPublish && live && (
              <label className="zs-check">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  disabled={!isFeatured && featured.length >= 4}
                  onChange={(e) =>
                    run("feature", () => setFeaturedAction(e.target.checked ? [...featured, data.id] : featured.filter((f) => f !== data.id)), e.target.checked ? "Now featured on the homepage." : "Removed from the homepage.")
                  }
                />
                <span>
                  Feature on the homepage
                  {!isFeatured && featured.length >= 4 && <span className="zs-small zs-muted"> (four already chosen)</span>}
                </span>
              </label>
            )}
            <VersionsButton entity="project" id={data.id} onRestored={() => window.location.reload()} />
          </div>
        </aside>
      </div>
    </div>
  );
}

export function SaveState({ status, savedAt, error }: { status: string; savedAt: string; error: string | null }) {
  if (status === "saving") return <Spinner label="Saving…" />;
  if (status === "error") return <span className="zs-badge is-red">{error ?? "Not saved"}</span>;
  if (status === "dirty") return <span className="zs-savebar">Unsaved changes</span>;
  return <span className="zs-savebar">Draft saved {fmtDate(savedAt)}</span>;
}

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
