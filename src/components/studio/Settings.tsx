"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { addCategoryAction, addUserAction, changePasswordAction, removeCategoryAction, renameCategoryAction, resetPasswordAction, updateUserAction } from "@/app/admin/_actions/content";
import { Button, Dialog, Field, fmtDate, useUi } from "./ui";

type Person = { id: string; name: string; email: string; role: "admin" | "editor"; canPublish: boolean; active: boolean; lastLoginAt: string | null };
type Category = { id: string; name: string; used: number };
type Status = { label: string; ok: boolean; detail: string }[];

export function Settings({ me, people, categories, status }: { me: { id: string; role: "admin" | "editor" }; people: Person[]; categories: Category[]; status: Status }) {
  const isAdmin = me.role === "admin";
  return (
    <>
      <div className="zs-head">
        <div>
          <h1>Settings</h1>
          <p>{isAdmin ? "People who can sign in, project categories, and your own password." : "Your password."}</p>
        </div>
      </div>
      <div className="zs-grid">
        {isAdmin && <People me={me.id} people={people} />}
        {isAdmin && <Categories categories={categories} />}
        <Password />
        {isAdmin && (
          <section className="zs-card zs-grid">
            <h2>Connections</h2>
            <dl className="zs-dl">
              {status.map((s) => (
                <div key={s.label} style={{ display: "contents" }}>
                  <dt>{s.label}</dt>
                  <dd>
                    <span className={`zs-badge ${s.ok ? "is-live" : "is-changed"}`}>{s.ok ? "Connected" : "Not set"}</span> <span className="zs-small zs-muted">{s.detail}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="zs-small zs-muted">Connection settings live in the hosting environment, never here. See CONTENT_STUDIO_SETUP.md.</p>
          </section>
        )}
      </div>
    </>
  );
}

function People({ me, people }: { me: string; people: Person[] }) {
  const router = useRouter();
  const { toast } = useUi();
  const [editing, setEditing] = useState<Person | null>(null);
  const [resetting, setResetting] = useState<Person | null>(null);
  return (
    <section className="zs-card zs-grid">
      <div className="zs-head" style={{ marginBottom: 0 }}>
        <h2>People</h2>
        <Button small tone="primary" icon="plus" onClick={() => setEditing({ id: "", name: "", email: "", role: "editor", canPublish: false, active: true, lastLoginAt: null })}>
          Add a person
        </Button>
      </div>
      <p className="zs-small zs-muted">There is no sign-up page: only people added here can sign in. Administrators can do everything; editors can upload and edit, and publish only if allowed.</p>
      <div className="zs-table" role="table">
        {people.map((p) => (
          <div key={p.id} className="zs-row" role="row">
            <div className="zs-row__meta" style={{ flex: 1 }}>
              <span className="zs-row__title">
                {p.name}
                {p.id === me ? " (you)" : ""}
              </span>
              <span className="zs-small zs-muted">
                {p.email} · {p.role === "admin" ? "Administrator" : p.canPublish ? "Editor, can publish" : "Editor"} · {p.lastLoginAt ? `last signed in ${fmtDate(p.lastLoginAt)}` : "never signed in"}
              </span>
            </div>
            {!p.active && <span className="zs-badge">Turned off</span>}
            <div className="zs-actions">
              <Button small onClick={() => setEditing(p)}>
                Edit
              </Button>
              <Button small onClick={() => setResetting(p)}>
                New password
              </Button>
              {p.id !== me && (
                <Button
                  small
                  tone={p.active ? "danger" : undefined}
                  onClick={async () => {
                    const r = await updateUserAction(p.id, { name: p.name, email: p.email, role: p.role, canPublish: p.canPublish }, !p.active);
                    if (r.ok) {
                      toast(p.active ? `${p.name} can no longer sign in.` : `${p.name} can sign in again.`);
                      router.refresh();
                    } else toast(r.error, "error");
                  }}
                >
                  {p.active ? "Turn off" : "Turn on"}
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
      {editing && <PersonDialog key={editing.id || "new"} person={editing} isSelf={editing.id === me} onClose={() => setEditing(null)} onSaved={() => (setEditing(null), router.refresh())} />}
      {resetting && <ResetDialog person={resetting} onClose={() => setResetting(null)} />}
    </section>
  );
}

function PersonDialog({ person, isSelf, onClose, onSaved }: { person: Person; isSelf: boolean; onClose: () => void; onSaved: () => void }) {
  const { toast } = useUi();
  const [p, setP] = useState(person);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const isNew = !person.id;
  const save = async () => {
    setBusy(true);
    const input = { name: p.name, email: p.email, role: p.role, canPublish: p.role === "admin" || p.canPublish };
    const r = isNew ? await addUserAction(input, password) : await updateUserAction(p.id, input, p.active);
    setBusy(false);
    if (r.ok) {
      toast(isNew ? `${p.name} can now sign in. Share their password with them privately.` : "Saved.");
      onSaved();
    } else toast(r.error, "error");
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title={isNew ? "Add a person" : `Edit ${person.name}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button tone="primary" busy={busy} disabled={!p.name.trim() || !p.email.trim() || (isNew && password.length < 12)} onClick={save}>
            {isNew ? "Add" : "Save"}
          </Button>
        </>
      }
    >
      <div className="zs-grid">
        <Field label="Name">
          <input className="zs-input" value={p.name} maxLength={80} onChange={(e) => setP({ ...p, name: e.target.value })} autoFocus />
        </Field>
        <Field label="Email" hint="They sign in with this.">
          <input className="zs-input" type="email" value={p.email} maxLength={200} onChange={(e) => setP({ ...p, email: e.target.value })} autoComplete="off" />
        </Field>
        <Field label="Role">
          <select className="zs-select" value={p.role} disabled={isSelf} onChange={(e) => setP({ ...p, role: e.target.value as Person["role"] })}>
            <option value="editor">Content editor</option>
            <option value="admin">Administrator</option>
          </select>
        </Field>
        {p.role === "editor" && (
          <label className="zs-check">
            <input type="checkbox" checked={p.canPublish} onChange={(e) => setP({ ...p, canPublish: e.target.checked })} /> Allowed to publish to the live website
          </label>
        )}
        {isNew && (
          <Field label="First password" hint="At least 12 characters, with letters and numbers or symbols. They can change it in Settings.">
            <input className="zs-input" type="text" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          </Field>
        )}
      </div>
    </Dialog>
  );
}

function ResetDialog({ person, onClose }: { person: Person; onClose: () => void }) {
  const { toast } = useUi();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Dialog
      open
      onClose={onClose}
      title={`New password for ${person.name}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            tone="primary"
            busy={busy}
            disabled={password.length < 12}
            onClick={async () => {
              setBusy(true);
              const r = await resetPasswordAction(person.id, password);
              setBusy(false);
              if (r.ok) {
                toast("Password changed. They are signed out everywhere.");
                onClose();
              } else toast(r.error, "error");
            }}
          >
            Set password
          </Button>
        </>
      }
    >
      <Field label="New password" hint="At least 12 characters, with letters and numbers or symbols. Share it with them privately.">
        <input className="zs-input" type="text" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" autoFocus />
      </Field>
    </Dialog>
  );
}

function Categories({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const { toast, confirm } = useUi();
  const [name, setName] = useState("");
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const done = (r: { ok: boolean; error?: string }, msg: string) => {
    if (r.ok) {
      toast(msg);
      router.refresh();
    } else toast(r.error ?? "That did not work.", "error");
  };
  return (
    <section className="zs-card zs-grid">
      <h2>Project categories</h2>
      <div className="zs-chips">
        {categories.map((c) =>
          renaming?.id === c.id ? (
            <form
              key={c.id}
              className="zs-actions"
              onSubmit={async (e) => {
                e.preventDefault();
                done(await renameCategoryAction(c.id, renaming.name), "Renamed, and updated on every project.");
                setRenaming(null);
              }}
            >
              <input className="zs-input" style={{ width: "12rem" }} value={renaming.name} maxLength={60} onChange={(e) => setRenaming({ ...renaming, name: e.target.value })} autoFocus aria-label="Category name" />
              <Button small type="submit" tone="primary">
                Save
              </Button>
              <Button small onClick={() => setRenaming(null)}>
                Cancel
              </Button>
            </form>
          ) : (
            <span key={c.id} className="zs-chip" style={{ gap: "0.4rem" }}>
              <button type="button" onClick={() => setRenaming({ id: c.id, name: c.name })} title="Rename">
                {c.name}
              </button>
              <span className="zs-muted">{c.used}</span>
              <button
                type="button"
                aria-label={`Remove ${c.name}`}
                title={c.used ? "Used by projects" : "Remove"}
                disabled={c.used > 0}
                onClick={async () => {
                  if (await confirm({ title: `Remove “${c.name}”?`, body: <p>It is no longer offered for projects.</p>, confirm: "Remove", danger: true })) done(await removeCategoryAction(c.id), "Removed.");
                }}
              >
                ✕
              </button>
            </span>
          ),
        )}
      </div>
      <p className="zs-small zs-muted">Click a name to rename it. The number is how many projects use it; a category in use cannot be removed.</p>
      <form
        className="zs-actions"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!name.trim()) return;
          const r = await addCategoryAction(name);
          done(r, "Category added.");
          if (r.ok) setName("");
        }}
      >
        <input className="zs-input" style={{ flex: 1 }} placeholder="New category" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} aria-label="New category" />
        <Button type="submit" icon="plus" disabled={!name.trim()}>
          Add
        </Button>
      </form>
    </section>
  );
}

function Password() {
  const { toast } = useUi();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <section className="zs-card">
      <form
        className="zs-grid"
        style={{ maxWidth: "26rem" }}
        onSubmit={async (e) => {
          e.preventDefault();
          if (next !== again) return toast("The new passwords do not match.", "error");
          setBusy(true);
          const r = await changePasswordAction(current, next);
          setBusy(false);
          if (r.ok) {
            toast("Password changed. Other devices are signed out.");
            setCurrent("");
            setNext("");
            setAgain("");
          } else toast(r.error, "error");
        }}
      >
        <h2>Your password</h2>
        <Field label="Current password">
          <input className="zs-input" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" required />
        </Field>
        <Field label="New password" hint="At least 12 characters, with letters and numbers or symbols.">
          <input className="zs-input" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" required minLength={12} />
        </Field>
        <Field label="New password again">
          <input className="zs-input" type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" required />
        </Field>
        <div>
          <Button type="submit" tone="primary" busy={busy}>
            Change password
          </Button>
        </div>
      </form>
    </section>
  );
}
