import "server-only";
import { collections } from "./db";
import { collectIds } from "./media";
import type { MediaRef } from "./model";
import { publicUrl, signGet } from "./storage";
import type { MediaDoc, StoredFile } from "./types";
import type { Clip, Pic, Shown } from "./view";

/**
 * Turns media references into URLs. "public" uses only files already copied to the
 * public bucket (anything else resolves to nothing, so the live site never links to a
 * private file); "private" signs short-lived URLs for the studio and previews.
 */
export type Mode = "public" | "private";

export async function loadResolver(content: unknown, mode: Mode) {
  const ids = [...collectIds(content)];
  const docs = ids.length ? await (await collections.media()).find({ _id: { $in: ids }, status: "ready" }).toArray() : [];
  const byId = new Map(docs.map((d) => [d._id, d]));
  const urls = new Map<string, string>();
  if (mode === "private") {
    const keys = docs.flatMap((d) => [d.original.key, ...d.variants.map((v) => v.key), d.thumb?.key, d.poster?.key].filter(Boolean) as string[]);
    await Promise.all(keys.map(async (k) => urls.set(k, await signGet(k, 4 * 3600))));
  }
  const url = (d: MediaDoc, key: string) => (mode === "private" ? urls.get(key) ?? null : d.publicKeys.includes(key) ? publicUrl(key) : null);

  const pic = (d: MediaDoc, files: StoredFile[], ref?: MediaRef): Pic | null => {
    const usable = files.map((f) => ({ f, u: url(d, f.key) })).filter((x): x is { f: StoredFile; u: string } => Boolean(x.u));
    const top = usable.at(-1);
    if (!top) return null;
    return {
      src: top.u,
      srcSet: usable.map((x) => `${x.u} ${x.f.width}w`).join(", "),
      width: top.f.width,
      height: top.f.height,
      alt: ref?.alt?.trim() || d.alt,
      caption: ref?.caption?.trim() || d.caption,
    };
  };

  const shown = (ref: MediaRef | null | undefined): Shown | null => {
    const d = ref && byId.get(ref.id);
    if (!d) return null;
    if (d.kind === "image") {
      const p = pic(d, d.variants.length ? d.variants : d.thumb ? [d.thumb] : [], ref);
      return p ? { id: d._id, kind: "image", pic: p } : null;
    }
    if (mode === "public" && !d.webReady) return null;
    const src = url(d, d.original.key);
    if (!src) return null;
    const clip: Clip = {
      src,
      poster: d.poster ? pic(d, [d.poster], ref) : null,
      width: d.width,
      height: d.height,
      duration: d.duration,
      alt: ref?.alt?.trim() || d.alt,
      caption: ref?.caption?.trim() || d.caption,
    };
    return { id: d._id, kind: "video", clip };
  };

  return {
    shown,
    pic: (ref: MediaRef | null | undefined) => {
      const s = shown(ref);
      return s?.kind === "image" ? s.pic : s?.kind === "video" ? s.clip.poster : null;
    },
    clip: (ref: MediaRef | null | undefined) => {
      const s = shown(ref);
      return s?.kind === "video" ? s.clip : null;
    },
    doc: (id: string) => byId.get(id) ?? null,
  };
}
export type Resolver = Awaited<ReturnType<typeof loadResolver>>;
