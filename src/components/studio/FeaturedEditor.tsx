"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { setFeaturedAction } from "@/app/admin/_actions/content";
import { Button, Empty, Icon, useUi } from "./ui";
import { useSortable } from "./useSortable";

type P = { id: string; title: string; number: number; thumb: string | null };
// The homepage layout: one wide card, a large and a small card, one wide card.
const SPANS = [12, 8, 4, 12];

export function FeaturedEditor({ projects, initial, canEdit }: { projects: P[]; initial: string[]; canEdit: boolean }) {
  const router = useRouter();
  const { toast } = useUi();
  const [ids, setIds] = useState(initial);
  const [busy, setBusy] = useState(false);
  const sort = useSortable(ids, setIds);
  const byId = (id: string) => projects.find((p) => p.id === id);
  const dirty = JSON.stringify(ids) !== JSON.stringify(initial);
  // What the homepage will really show: chosen first, then the next live projects in order.
  const shown = [...ids.map(byId).filter((p): p is P => Boolean(p)), ...projects.filter((p) => !ids.includes(p.id))].slice(0, 4);

  const save = async () => {
    setBusy(true);
    const r = await setFeaturedAction(ids);
    setBusy(false);
    if (!r.ok) return toast(r.error, "error");
    toast("Saved. The homepage is updated.");
    router.refresh();
  };

  if (!projects.length) return <div className="zs-card"><Empty title="No live projects yet">Publish a project first; then it can be featured here.</Empty></div>;

  return (
    <div className="zs-split">
      <div className="zs-grid">
        <section className="zs-card">
          <h2>Chosen ({ids.length}/4)</h2>
          <p className="zs-sub">Drag to change the order.</p>
          {ids.length === 0 && <p className="zs-note">Nothing chosen: the first four live projects are shown.</p>}
          <div className="zs-rows" {...sort.list}>
            {ids.map((id, i) => {
              const p = byId(id);
              return (
                <div key={id} className="zs-row" data-sort-item>
                  <button type="button" className="zs-handle" disabled={!canEdit} {...sort.handle}>
                    <Icon name="drag" />
                  </button>
                  <span className="zs-row__thumb">{p?.thumb && <img src={p.thumb} alt="" />}</span>
                  <span className="zs-row__title">
                    {i + 1}. {p?.title}
                  </span>
                  <Button small tone="ghost" disabled={!canEdit} onClick={() => setIds(ids.filter((x) => x !== id))}>
                    Remove
                  </Button>
                </div>
              );
            })}
          </div>
        </section>
        <section className="zs-card">
          <h2>Live projects</h2>
          <div className="zs-rows">
            {projects.map((p) => (
              <div key={p.id} className="zs-row" style={{ gridTemplateColumns: "4.5rem minmax(0,1fr) auto" }}>
                <span className="zs-row__thumb">{p.thumb && <img src={p.thumb} alt="" />}</span>
                <span className="zs-row__title">
                  <span className="zs-muted">Project {String(p.number).padStart(2, "0")} · </span>
                  {p.title}
                </span>
                <Button small disabled={!canEdit || ids.includes(p.id) || ids.length >= 4} onClick={() => setIds([...ids, p.id])}>
                  {ids.includes(p.id) ? "Chosen" : "Feature"}
                </Button>
              </div>
            ))}
          </div>
        </section>
      </div>
      <aside className="zs-sticky zs-card zs-grid">
        <h2>Homepage preview</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: "0.4rem" }}>
          {shown.map((p, i) => (
            <div key={p.id} style={{ gridColumn: `span ${shown.length === 3 && i === 1 ? 12 : SPANS[i]}`, aspectRatio: SPANS[i] === 4 ? "4 / 5" : "16 / 7", borderRadius: "0.5rem", overflow: "hidden", background: "var(--zs-soft)", position: "relative" }}>
              
              {p.thumb && <img src={p.thumb} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
              <span style={{ position: "absolute", left: 6, bottom: 6, fontSize: 11, fontWeight: 600, color: "#fff", textShadow: "0 1px 3px rgb(0 0 0 / .6)" }}>{p.title}</span>
            </div>
          ))}
        </div>
        {canEdit ? (
          <Button tone="primary" busy={busy} disabled={!dirty} onClick={save}>
            Save and update homepage
          </Button>
        ) : (
          <p className="zs-small zs-muted">Only people who can publish may change this.</p>
        )}
      </aside>
    </div>
  );
}
