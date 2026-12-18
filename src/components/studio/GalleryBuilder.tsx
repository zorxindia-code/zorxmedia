"use client";

import { useState } from "react";
import { BLOCKS, type BlockType, type GalleryBlock, type MediaRef } from "@/lib/cms/model";
import { MediaPicker, useMedia, type Accept } from "./media";
import { Button, Dialog, Field, Icon } from "./ui";
import { useSortable } from "./useSortable";

/** Little pictures of each layout, so the choice is visual. */
const SHAPES: Record<BlockType, { cols: string; cells: ("p" | "v")[] }> = {
  landscape: { cols: "1fr", cells: ["p"] },
  portrait: { cols: "0.5fr", cells: ["p"] },
  two: { cols: "1fr 1fr", cells: ["p", "p"] },
  three: { cols: "1fr 1fr 1fr", cells: ["p", "p", "p"] },
  video: { cols: "1fr", cells: ["v"] },
  reel: { cols: "0.3fr", cells: ["v"] },
  mixed: { cols: "1fr 1fr", cells: ["p", "v"] },
};
const cellShape = (t: BlockType) => (t === "portrait" ? "tall" : t === "reel" ? "reel" : t === "three" ? "tall" : "wide");

export function GalleryBuilder({ value, onChange, folder }: { value: GalleryBlock[]; onChange: (v: GalleryBlock[]) => void; folder: string | null }) {
  const { get } = useMedia();
  const sort = useSortable(value, onChange);
  const [pick, setPick] = useState<{ block: number; slot: number; accept: Accept } | null>(null);
  const [text, setText] = useState<{ block: number; slot: number; ref: MediaRef } | null>(null);

  const add = (type: BlockType) => onChange([...value, { id: crypto.randomUUID(), type, items: BLOCKS[type].slots.map(() => null) }]);
  const setItem = (b: number, s: number, ref: MediaRef | null) => onChange(value.map((blk, i) => (i === b ? { ...blk, items: blk.items.map((x, k) => (k === s ? ref : x)) } : blk)));

  return (
    <div className="zs-grid">
      {value.length === 0 && <p className="zs-note">Build the project page from the layouts below. Each layout keeps the website’s own design, so pages always look finished.</p>}
      <div className="zs-blocks" {...sort.list}>
        {value.map((block, b) => {
          const def = BLOCKS[block.type];
          return (
            <section key={block.id} className="zs-block" data-sort-item aria-label={def.label}>
              <div className="zs-block__head">
                <button type="button" className="zs-handle" {...sort.handle}>
                  <Icon name="drag" />
                </button>
                <span>{def.label}</span>
                <Button small tone="ghost" icon="up" aria-label="Move up" disabled={b === 0} onClick={() => onChange(swap(value, b, b - 1))} />
                <Button small tone="ghost" icon="down" aria-label="Move down" disabled={b === value.length - 1} onClick={() => onChange(swap(value, b, b + 1))} />
                <Button small tone="ghost" icon="x" aria-label="Remove this layout" onClick={() => onChange(value.filter((_, i) => i !== b))} />
              </div>
              <div className="zs-block__body" data-cols={def.slots.length > 1 ? def.slots.length : undefined} data-type={block.type}>
                {def.slots.map((slot, s) => {
                  const ref = block.items[s] ?? null;
                  const item = ref ? get(ref.id) : undefined;
                  const accept: Accept = slot;
                  return (
                    <div key={s} className="zs-cell" data-shape={cellShape(block.type)}>
                      
                      {item?.thumb && <img src={item.thumb} alt="" />}
                      {!ref && <span>{accept === "video" ? "Add a video" : accept === "image" ? "Add a picture" : "Add a photo or video"}</span>}
                      <div className="zs-cell__tools">
                        <Button small onClick={() => setPick({ block: b, slot: s, accept })}>
                          {ref ? "Replace" : "Choose"}
                        </Button>
                        {ref && (
                          <>
                            <Button small onClick={() => setText({ block: b, slot: s, ref })}>
                              Text
                            </Button>
                            <Button small icon="x" aria-label="Remove" onClick={() => setItem(b, s, null)} />
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <div>
        <p className="zs-small zs-muted" style={{ marginBottom: "0.5rem" }}>
          Add a layout
        </p>
        <div className="zs-addblocks">
          {(Object.keys(BLOCKS) as BlockType[]).map((t) => (
            <button key={t} type="button" onClick={() => add(t)}>
              <i style={{ gridTemplateColumns: SHAPES[t].cols, justifyContent: "center" }}>
                {SHAPES[t].cells.map((c, k) => (
                  <b key={k} className={c === "v" ? "v" : ""} />
                ))}
              </i>
              {BLOCKS[t].label}
            </button>
          ))}
        </div>
      </div>
      <MediaPicker
        open={Boolean(pick)}
        onClose={() => setPick(null)}
        accept={pick?.accept ?? "any"}
        folder={folder}
        onPick={([m]) => {
          if (m && pick) setItem(pick.block, pick.slot, { id: m.id });
        }}
      />
      <TextDialog
        key={text ? `${text.block}-${text.slot}` : "none"}
        at={text}
        onClose={() => setText(null)}
        onSave={(ref) => {
          if (text) setItem(text.block, text.slot, ref);
          setText(null);
        }}
      />
    </div>
  );
}

function TextDialog({ at, onClose, onSave }: { at: { ref: MediaRef } | null; onClose: () => void; onSave: (ref: MediaRef) => void }) {
  const { get } = useMedia();
  const [alt, setAlt] = useState(at?.ref.alt ?? "");
  const [caption, setCaption] = useState(at?.ref.caption ?? "");
  const item = at ? get(at.ref.id) : undefined;
  return (
    <Dialog
      open={Boolean(at)}
      onClose={onClose}
      title="Text for this picture"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button tone="primary" onClick={() => at && onSave({ ...at.ref, alt, caption })}>
            Done
          </Button>
        </>
      }
    >
      <div className="zs-grid">
        <Field label="Alt text" hint={item?.alt ? `Leave empty to use the library text: “${item.alt}”` : "Describe what is in the picture, for people who cannot see it."}>
          <input className="zs-input" value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={300} />
        </Field>
        <Field label="Caption (optional)" hint="Shown on the picture.">
          <input className="zs-input" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={300} />
        </Field>
      </div>
    </Dialog>
  );
}

const swap = <T,>(list: T[], a: number, b: number) => {
  const next = [...list];
  [next[a], next[b]] = [next[b]!, next[a]!];
  return next;
};
