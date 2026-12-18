"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createBtsAction } from "@/app/admin/_actions/content";
import { createProjectAction } from "@/app/admin/_actions/projects";
import { Button, Dialog, Field, useUi } from "./ui";

export function NewProjectButton({ tone = "primary" }: { tone?: "primary" | "dark" }) {
  const router = useRouter();
  const { toast } = useUi();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const create = async () => {
    setBusy(true);
    const r = await createProjectAction(title);
    setBusy(false);
    if (!r.ok) return toast(r.error, "error");
    router.push(`/admin/projects/${r.id}`);
  };
  return (
    <>
      <Button tone={tone} icon="plus" onClick={() => setOpen(true)}>
        New project
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="New project"
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button tone="primary" busy={busy} disabled={!title.trim()} onClick={create}>
              Create draft
            </Button>
          </>
        }
      >
        <form onSubmit={(e) => (e.preventDefault(), title.trim() && create())}>
          <Field label="Project title" hint="You can change it later. Nothing appears on the website until you publish.">
            <input className="zs-input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} autoFocus placeholder="e.g. Emaar Beachfront launch film" />
          </Field>
        </form>
      </Dialog>
    </>
  );
}

export function NewBtsButton() {
  const router = useRouter();
  const { toast } = useUi();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      icon="plus"
      busy={busy}
      onClick={async () => {
        setBusy(true);
        const r = await createBtsAction();
        setBusy(false);
        if (!r.ok) return toast(r.error, "error");
        router.push(`/admin/bts/${r.id}`);
      }}
    >
      New BTS story
    </Button>
  );
}
