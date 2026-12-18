"use server";

import type { Collection } from "mongodb";
import { z } from "zod";
import { act } from "@/lib/cms/act";
import { requireUser } from "@/lib/cms/auth";
import { collections } from "@/lib/cms/db";
import { library, mediaItems, type LibraryQuery } from "@/lib/cms/items";
import { logActivity, stamp } from "@/lib/cms/log";
import * as media from "@/lib/cms/media";
import { refreshSite } from "@/lib/cms/revalidate";
import { uploadSchema, uuid } from "@/lib/cms/schemas";
import { ContentError } from "@/lib/cms/repo/projects";

export async function beginUploadAction(input: unknown) {
  return act(async () => {
    const user = await requireUser();
    const req = uploadSchema.safeParse(input);
    if (!req.success) throw new ContentError("This file's details could not be read.");
    return media.beginUpload(user, req.data);
  });
}

export async function signPartsAction(id: string, parts: number[]) {
  return act(async () => ({ urls: await media.signParts(await requireUser(), uuid.parse(id), z.array(z.number().int()).max(200).parse(parts)) }));
}

export async function storedPartsAction(id: string) {
  return act(async () => ({ parts: await media.storedParts(await requireUser(), uuid.parse(id)) }));
}

export async function completeUploadAction(id: string, parts: { part: number; etag: string }[] | null) {
  return act(async () => {
    const user = await requireUser();
    const clean = parts ? z.array(z.object({ part: z.number().int().positive(), etag: z.string().max(200) })).max(10000).parse(parts) : null;
    await media.completeUpload(user, uuid.parse(id), clean);
    const [item] = await mediaItems([id]);
    return { item: item! };
  });
}

export async function abortUploadAction(id: string) {
  return act(async () => media.abortUpload(await requireUser(), uuid.parse(id)));
}

export async function libraryAction(query: LibraryQuery) {
  return act(async () => {
    await requireUser();
    return library({ ...query, q: String(query.q ?? "").slice(0, 80), page: Number(query.page) || 0 });
  });
}

export async function itemsAction(ids: string[]) {
  return act(async () => {
    await requireUser();
    return { items: await mediaItems(z.array(uuid).max(500).parse(ids)) };
  });
}

const metaSchema = z.object({ alt: z.string().max(300), caption: z.string().max(300), folder: z.string().max(80).nullable() });

export async function updateMediaAction(id: string, input: unknown) {
  return act(async () => {
    const user = await requireUser();
    const m = metaSchema.parse(input);
    const res = await (await collections.media()).findOneAndUpdate(
      { _id: uuid.parse(id) },
      { $set: { alt: m.alt.trim(), caption: m.caption.trim(), folder: m.folder?.trim() || null, ...stamp(user) } },
    );
    if (!res) throw new ContentError("File not found.");
    // Alt text and captions on live pages come from here.
    if (res.publicKeys.length) refreshSite();
  });
}

export async function deleteMediaAction(id: string) {
  return act(async () => media.deleteMedia(await requireUser(), uuid.parse(id)));
}

/**
 * Points every draft that uses `from` at `to` instead. What is live keeps the old file
 * until the next publish, so a replacement can be checked in preview first.
 */
export async function replaceMediaAction(from: string, to: string) {
  return act(async () => {
    const user = await requireUser();
    const [a, b] = [uuid.parse(from), uuid.parse(to)];
    const col = await collections.media();
    const [old, next] = await Promise.all([col.findOne({ _id: a }), col.findOne({ _id: b, status: "ready" })]);
    if (!old || !next) throw new ContentError("File not found.");
    if (old.kind !== next.kind) throw new ContentError("Replace a photo with a photo, or a video with a video.");
    const swap = (v: unknown): unknown =>
      Array.isArray(v) ? v.map(swap) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === "id" && x === a ? b : swap(x)])) : v;
    let changed = 0;
    for (const name of ["projects", "bts", "services", "showreel"] as const) {
      const c = (await collections[name]()) as unknown as Collection<{ _id: string; draft: unknown }>;
      for (const doc of await c.find({}).toArray()) {
        const next_ = swap(doc.draft);
        if (JSON.stringify(next_) !== JSON.stringify(doc.draft)) {
          await c.updateOne({ _id: doc._id }, { $set: { draft: next_ }, $inc: { rev: 1 } });
          changed++;
        }
      }
    }
    await col.updateOne({ _id: b }, { $set: { alt: next.alt || old.alt, caption: next.caption || old.caption, folder: next.folder ?? old.folder } });
    await logActivity(user, "replaced", "media", a, `${old.filename} → ${next.filename} in ${changed} draft${changed === 1 ? "" : "s"}`);
    return { changed };
  });
}

/** Removes abandoned uploads, and takes files nothing live uses out of the public bucket. */
export async function cleanupAction() {
  return act(async () => {
    const user = await requireUser({ role: "admin" });
    const abandoned = await media.cleanAbandoned();
    const unpublished = await media.prunePublic();
    await logActivity(user, "cleaned up storage", "media", "-", `${abandoned} abandoned, ${unpublished} made private`);
    return { abandoned, unpublished };
  });
}
