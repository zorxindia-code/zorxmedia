"use client";

import { useState } from "react";
import { btsVersionsAction, restoreBtsVersionAction, restoreServiceVersionAction, restoreShowreelAction, serviceVersionsAction, showreelVersionsAction } from "@/app/admin/_actions/content";
import { projectVersionsAction, restoreProjectVersionAction } from "@/app/admin/_actions/projects";
import { Button, Dialog, Empty, fmtDate, Spinner, useUi } from "./ui";

type Entity = "project" | "bts" | "service" | "showreel";
type V = { id: string; rev: number; at: string; by: string };

const load = (entity: Entity, id: string) =>
  entity === "project" ? projectVersionsAction(id) : entity === "bts" ? btsVersionsAction(id) : entity === "service" ? serviceVersionsAction(id) : showreelVersionsAction();
const restore = (entity: Entity, id: string, v: string) =>
  entity === "project"
    ? restoreProjectVersionAction(id, v)
    : entity === "bts"
      ? restoreBtsVersionAction(id, v)
      : entity === "service"
        ? restoreServiceVersionAction(id, v)
        : restoreShowreelAction(v);

/**
 * Every publish is kept. Restoring copies a version into the draft (the showreel, whose
 * draft is only media, is put live again after the same checks as a publish).
 */
export function VersionsButton({ entity, id, onRestored }: { entity: Entity; id: string; onRestored: () => void }) {
  const { toast, confirm } = useUi();
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<V[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const show = async () => {
    setOpen(true);
    setList(null);
    const r = await load(entity, id);
    if (r.ok) setList(r.versions);
    else {
      toast(r.error, "error");
      setOpen(false);
    }
  };
  const live = entity === "showreel";
  return (
    <>
      <Button small icon="history" onClick={show}>
        Published versions
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Published versions">
        {!list ? (
          <Spinner />
        ) : !list.length ? (
          <Empty title="Nothing published yet">Each publish is saved here so it can be brought back.</Empty>
        ) : (
          <table className="zs-table">
            <tbody>
              {list.map((v, i) => (
                <tr key={v.id}>
                  <td>
                    <strong>{fmtDate(v.at)}</strong>
                    <div className="zs-small zs-muted">
                      by {v.by}
                      {i === 0 && " · most recent"}
                    </div>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <Button
                      small
                      busy={busy === v.id}
                      onClick={async () => {
                        const ok = await confirm({
                          title: live ? "Put this showreel live again?" : "Restore this version?",
                          body: <p>{live ? "The homepage showreel goes back to this version straight away." : "Your current draft is replaced by this version. Nothing changes on the website until you publish."}</p>,
                          confirm: live ? "Restore and publish" : "Restore to draft",
                        });
                        if (!ok) return;
                        setBusy(v.id);
                        const r = await restore(entity, id, v.id);
                        setBusy(null);
                        if (!r.ok) return toast(r.error, "error");
                        toast(live ? "Restored and published." : "Restored to the draft.");
                        setOpen(false);
                        onRestored();
                      }}
                    >
                      Restore
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Dialog>
    </>
  );
}
