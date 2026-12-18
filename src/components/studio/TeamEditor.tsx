"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteTeamAction, reorderTeamAction, saveTeamAction } from "@/app/admin/_actions/content";
import type { MediaItem } from "@/lib/cms/items";
import type { MediaRef } from "@/lib/cms/model";
import { MediaCache, MediaSlot, useMedia } from "./media";
import { Button, Dialog, Empty, Field, Icon, useUi } from "./ui";
import { useSortable } from "./useSortable";

export type Member = { id: string; name: string; role: string; bio: string; photo: MediaRef | null; visible: boolean; links: { label: string; url: string }[] };

export function TeamEditor(props: { members: Member[]; media: MediaItem[]; canEdit: boolean }) {
  return (
    <MediaCache initial={props.media}>
      <Team {...props} />
    </MediaCache>
  );
}

const blank = (): Member => ({ id: "", name: "", role: "", bio: "", photo: null, visible: true, links: [] });

function Team({ members, canEdit }: { members: Member[]; canEdit: boolean }) {
  const router = useRouter();
  const { toast, confirm } = useUi();
  const { get } = useMedia();
  const [order, setOrder] = useState(members);
  const [seen, setSeen] = useState(members);
  const [editing, setEditing] = useState<Member | null>(null);
  if (seen !== members) {
    setSeen(members);
    setOrder(members);
  }
  const sort = useSortable(order, async (next) => {
    setOrder(next);
    const r = await reorderTeamAction(next.map((m) => m.id));
    if (!r.ok) toast(r.error, "error");
  });

  return (
    <>
      <div className="zs-head">
        <div>
          <h1>Team</h1>
          <p>The people shown in “The crew” on the About page. Changes here are live as soon as they are saved.</p>
        </div>
        {canEdit && (
          <Button tone="primary" icon="plus" onClick={() => setEditing(blank())}>
            Add a person
          </Button>
        )}
      </div>
      {!canEdit && <div className="zs-note" style={{ marginBottom: "1rem" }}>Team changes go live straight away, so only people who can publish can edit them.</div>}
      {!order.length ? (
        <Empty title="No one added yet">The About page shows no crew section until someone is added and visible.</Empty>
      ) : (
        <div className="zs-rows" {...sort.list}>
          {order.map((m) => {
            const pic = m.photo ? get(m.photo.id) : undefined;
            return (
              <div key={m.id} className="zs-row" data-sort-item>
                {canEdit && (
                  <button type="button" className="zs-handle" {...sort.handle}>
                    <Icon name="drag" />
                  </button>
                )}
                
                {pic?.thumb ? <img className="zs-avatar" src={pic.thumb} alt="" /> : <span className="zs-avatar" />}
                <div className="zs-row__meta" style={{ flex: 1 }}>
                  <span className="zs-row__title">{m.name}</span>
                  <span className="zs-small zs-muted">{m.role || "No role"}</span>
                </div>
                <span className={`zs-badge ${m.visible ? "is-live" : ""}`}>{m.visible ? "Shown" : "Hidden"}</span>
                {canEdit && (
                  <div className="zs-actions">
                    <Button small onClick={() => setEditing(m)}>
                      Edit
                    </Button>
                    <Button
                      small
                      tone="danger"
                      onClick={async () => {
                        if (!(await confirm({ title: `Remove ${m.name}?`, body: <p>They are taken off the About page. Their photo stays in the media library.</p>, confirm: "Remove", danger: true }))) return;
                        const r = await deleteTeamAction(m.id);
                        if (r.ok) {
                          toast("Removed.");
                          router.refresh();
                        } else toast(r.error, "error");
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {editing && (
        <MemberDialog
          key={editing.id || "new"}
          member={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            router.refresh();
          }}
        />
      )}
    </>
  );
}

function MemberDialog({ member, onClose, onSaved }: { member: Member; onClose: () => void; onSaved: () => void }) {
  const { toast } = useUi();
  const [m, setM] = useState(member);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Member>(k: K, v: Member[K]) => setM((x) => ({ ...x, [k]: v }));
  const save = async () => {
    setBusy(true);
    const { id, ...input } = m;
    const r = await saveTeamAction(id || null, { ...input, links: input.links.filter((l) => l.url.trim()) });
    setBusy(false);
    if (r.ok) {
      toast("Saved. The About page is updated.");
      onSaved();
    } else toast(r.error, "error");
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title={member.id ? `Edit ${member.name}` : "Add a person"}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button tone="primary" busy={busy} disabled={!m.name.trim()} onClick={save}>
            Save
          </Button>
        </>
      }
    >
      <div className="zs-grid">
        <Field label="Name">
          <input className="zs-input" value={m.name} maxLength={80} onChange={(e) => set("name", e.target.value)} autoFocus />
        </Field>
        <Field label="Role" hint="For example: Director of Photography">
          <input className="zs-input" value={m.role} maxLength={80} onChange={(e) => set("role", e.target.value)} />
        </Field>
        <MediaSlot label="Photo" hint="A square or portrait photo works best." value={m.photo} onChange={(v) => set("photo", v)} accept="image" folder="Team" />
        <Field label="Short bio (optional)">
          <textarea className="zs-textarea" value={m.bio} maxLength={600} onChange={(e) => set("bio", e.target.value)} />
        </Field>
        <div className="zs-field">
          <span>Links (optional)</span>
          {m.links.map((l, i) => (
            <div key={i} className="zs-actions">
              <input className="zs-input" style={{ flex: "0 1 9rem" }} placeholder="Instagram" value={l.label} maxLength={40} aria-label="Link name" onChange={(e) => set("links", m.links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
              <input className="zs-input" style={{ flex: 1 }} placeholder="https://" value={l.url} maxLength={300} aria-label="Link address" onChange={(e) => set("links", m.links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} />
              <Button small icon="x" aria-label="Remove link" onClick={() => set("links", m.links.filter((_, j) => j !== i))} />
            </div>
          ))}
          {m.links.length < 5 && (
            <Button small icon="plus" onClick={() => set("links", [...m.links, { label: "", url: "" }])}>
              Add a link
            </Button>
          )}
        </div>
        <label className="zs-check">
          <input type="checkbox" checked={m.visible} onChange={(e) => set("visible", e.target.checked)} /> Show on the About page
        </label>
      </div>
    </Dialog>
  );
}
