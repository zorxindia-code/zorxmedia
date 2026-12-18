import "server-only";
import { randomUUID } from "node:crypto";
import type { SessionUser } from "./auth";
import { collections } from "./db";
import { created, logActivity, stamp } from "./log";
import { IMAGE_TYPES, LIMITS, VIDEO_TYPES, type MediaKind } from "./model";
import * as r2 from "./storage";
import type { MediaDoc, StoredFile } from "./types";

export type Variant = { name: string; width: number; height: number; size: number };
export type UploadRequest = {
  filename: string;
  mime: string;
  size: number;
  kind: MediaKind;
  width: number;
  height: number;
  duration: number | null;
  webReady: boolean;
  faststart: boolean | null;
  folder: string | null;
  /** Files the browser prepared: w480.webp ... thumb.webp, poster.webp. */
  derived: Variant[];
};

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/quicktime": "mov" };
const DERIVED = /^(w\d{3,4}|thumb|poster)\.(webp|jpg)$/;
const typeOfKey = (key: string) => (key.endsWith(".jpg") ? "image/jpeg" : "image/webp");
export class UploadError extends Error {}

export async function beginUpload(user: SessionUser, req: UploadRequest) {
  const types: readonly string[] = req.kind === "image" ? IMAGE_TYPES : VIDEO_TYPES;
  if (!types.includes(req.mime)) throw new UploadError(`${req.filename}: this file type is not accepted.`);
  if (req.size <= 0 || req.size > LIMITS[req.kind]) throw new UploadError(`${req.filename}: the file is larger than ${Math.round(LIMITS[req.kind] / 1e6)} MB.`);
  if (req.derived.some((d) => !DERIVED.test(d.name) || d.size > 30 * 1024 * 1024)) throw new UploadError("Unexpected prepared file.");
  if (req.kind === "video" && !req.derived.some((d) => d.name.startsWith("poster."))) throw new UploadError(`${req.filename}: a poster frame is required.`);

  const id = randomUUID();
  const base = `m/${id}`;
  const originalKey = `${base}/original.${EXT[req.mime]}`;
  const multipart = req.size >= LIMITS.multipartFrom;
  const at = (name: string) => `${base}/${name}`;
  const pick = (name: string): StoredFile | null => {
    const d = req.derived.find((x) => x.name.startsWith(`${name}.`));
    return d ? { key: at(d.name), width: d.width, height: d.height, size: d.size } : null;
  };

  const doc: MediaDoc = {
    _id: id,
    kind: req.kind,
    status: "uploading",
    filename: req.filename.slice(0, 200),
    mime: req.mime,
    size: req.size,
    width: req.width,
    height: req.height,
    duration: req.duration,
    alt: "",
    caption: "",
    folder: req.folder,
    original: { key: originalKey, mime: req.mime, size: req.size },
    variants: req.derived
      .filter((d) => d.name.startsWith("w"))
      .sort((a, b) => a.width - b.width)
      .map((d) => ({ key: at(d.name), width: d.width, height: d.height, size: d.size })),
    thumb: pick("thumb"),
    poster: pick("poster"),
    webReady: req.kind === "video" ? req.webReady && req.mime === "video/mp4" : true,
    faststart: req.faststart,
    upload: { multipartId: multipart ? await r2.createMultipart(originalKey, req.mime) : null, partSize: multipart ? LIMITS.partSize : null },
    publicKeys: [],
    deletedAt: null,
    ...created(user),
  };
  await (await collections.media()).insertOne(doc);

  const derived = await Promise.all(req.derived.map(async (d) => ({ name: d.name, url: await r2.signPut(at(d.name)) })));
  return {
    id,
    original: multipart ? { multipart: true as const, partSize: LIMITS.partSize, parts: Math.ceil(req.size / LIMITS.partSize) } : { multipart: false as const, url: await r2.signPut(originalKey) },
    derived,
  };
}

async function own(user: SessionUser, id: string) {
  const doc = await (await collections.media()).findOne({ _id: id });
  if (!doc) throw new UploadError("That upload no longer exists.");
  if (user.role !== "admin" && doc.createdBy !== user._id) throw new UploadError("That upload belongs to someone else.");
  return doc;
}

export async function signParts(user: SessionUser, id: string, parts: number[]) {
  const doc = await own(user, id);
  const upload = doc.upload?.multipartId;
  if (doc.status !== "uploading" || !upload) throw new UploadError("This upload is not in progress.");
  const total = Math.ceil(doc.size / (doc.upload!.partSize ?? LIMITS.partSize));
  if (parts.some((p) => !Number.isInteger(p) || p < 1 || p > total)) throw new UploadError("Invalid part.");
  return Promise.all(parts.map(async (part) => ({ part, url: await r2.signPart(doc.original.key, upload, part) })));
}

/** Parts R2 already holds, for resuming. */
export async function storedParts(user: SessionUser, id: string) {
  const doc = await own(user, id);
  if (doc.status !== "uploading" || !doc.upload?.multipartId) return null;
  return r2.listParts(doc.original.key, doc.upload.multipartId);
}

/** Checks with R2 that every file really arrived at its full size before the file can be used. */
export async function completeUpload(user: SessionUser, id: string, parts: { part: number; etag: string }[] | null) {
  const doc = await own(user, id);
  if (doc.status === "ready") return doc;
  const media = await collections.media();
  try {
    if (doc.upload?.multipartId) {
      const stored = await r2.listParts(doc.original.key, doc.upload.multipartId);
      const total = Math.ceil(doc.size / (doc.upload.partSize ?? LIMITS.partSize));
      if (stored.length !== total) throw new UploadError(`Only ${stored.length} of ${total} parts arrived. Retry the upload.`);
      // R2's own list is the truth; the browser's ETags are only a cross-check.
      if (parts && parts.length === total && parts.some((p) => stored.find((s) => s.part === p.part)?.etag.replace(/"/g, "") !== p.etag.replace(/"/g, "")))
        throw new UploadError("The uploaded parts do not match. Retry the upload.");
      await r2.completeMultipart(doc.original.key, doc.upload.multipartId, stored);
    }
    const b = r2.buckets().private;
    const original = await r2.head(b, doc.original.key);
    if (!original || original.size !== doc.size) throw new UploadError(`${doc.filename} did not arrive in full.`);
    for (const f of [...doc.variants, doc.thumb, doc.poster].filter(Boolean) as StoredFile[]) {
      const h = await r2.head(b, f.key);
      if (!h || h.size !== f.size) throw new UploadError(`${doc.filename}: a prepared size is missing. Retry the upload.`);
    }
  } catch (e) {
    if (e instanceof UploadError) throw e;
    throw new UploadError(`${doc.filename}: storage did not confirm the upload. ${(e as Error).message}`);
  }
  await media.updateOne({ _id: id }, { $set: { status: "ready", upload: null, ...stamp(user) } });
  await logActivity(user, "uploaded", "media", id, doc.filename);
  return { ...doc, status: "ready" as const };
}

export async function abortUpload(user: SessionUser, id: string) {
  const doc = await own(user, id);
  if (doc.status === "ready") return;
  await discard(doc);
}

/** Removes a file's objects from both buckets and its record. */
async function discard(doc: MediaDoc) {
  if (doc.upload?.multipartId) await r2.abortMultipart(doc.original.key, doc.upload.multipartId).catch(() => {});
  const b = r2.buckets();
  const keys = [doc.original.key, ...doc.variants.map((v) => v.key), doc.thumb?.key, doc.poster?.key].filter(Boolean) as string[];
  await Promise.all(keys.map((k) => r2.remove(b.private, k)));
  await Promise.all(doc.publicKeys.map((k) => r2.remove(b.public, k)));
  await (await collections.media()).deleteOne({ _id: doc._id });
}

/** Uploads started more than a day ago and never finished. */
export async function cleanAbandoned() {
  const stale = await (await collections.media()).find({ status: { $ne: "ready" }, createdAt: { $lt: new Date(Date.now() - 24 * 3600 * 1000) } }).toArray();
  for (const doc of stale) await discard(doc);
  return stale.length;
}

// ---- references ----

/** Every `{ id }` in a content tree. Content is small, so a walk is simpler and safer than many queries. */
export function collectIds(value: unknown, into = new Set<string>()) {
  if (Array.isArray(value)) value.forEach((v) => collectIds(v, into));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (k === "id" && typeof v === "string") into.add(v);
      else collectIds(v, into);
    }
  }
  return into;
}

export type Usage = { label: string; href: string; live: boolean };
/** Where each file is used, in drafts and in what is live. */
export async function usageMap() {
  const map = new Map<string, Usage[]>();
  const add = (content: unknown, u: Usage) => collectIds(content).forEach((id) => map.set(id, [...(map.get(id) ?? []), u]));
  const [projects, bts, services, showreel, team] = await Promise.all([
    (await collections.projects()).find({}).toArray(),
    (await collections.bts()).find({}).toArray(),
    (await collections.services()).find({}).toArray(),
    (await collections.showreel()).find({}).toArray(),
    (await collections.team()).find({}).toArray(),
  ]);
  for (const p of projects) {
    add(p.draft, { label: `Project: ${p.draft.title}`, href: `/admin/projects/${p._id}`, live: false });
    if (p.published && p.status === "published") add(p.published, { label: `Project: ${p.published.title}`, href: `/admin/projects/${p._id}`, live: true });
  }
  for (const b of bts) {
    add(b.draft, { label: `BTS: ${b.draft.title}`, href: `/admin/bts/${b._id}`, live: false });
    if (b.published && b.status === "published") add(b.published, { label: `BTS: ${b.published.title}`, href: `/admin/bts/${b._id}`, live: true });
  }
  for (const s of services) {
    add(s.draft, { label: `Service: ${s._id}`, href: `/admin/services/${s._id}`, live: false });
    if (s.published) add(s.published, { label: `Service: ${s._id}`, href: `/admin/services/${s._id}`, live: true });
  }
  for (const s of showreel) {
    add(s.draft, { label: "Showreel", href: "/admin/showreel", live: false });
    if (s.published) add(s.published, { label: "Showreel", href: "/admin/showreel", live: true });
  }
  for (const t of team) if (t.photo) add({ id: t.photo.id }, { label: `Team: ${t.name}`, href: "/admin/team", live: t.visible });
  return map;
}

/** Files a publish needs, copied to the public bucket. Fails before anything changes if one is not usable. */
export async function makePublic(ids: Iterable<string>) {
  const list = [...new Set(ids)];
  if (!list.length) return;
  const media = await collections.media();
  const docs = await media.find({ _id: { $in: list } }).toArray();
  for (const d of docs) {
    if (d.status !== "ready") throw new UploadError(`${d.filename} has not finished uploading.`);
    if (d.kind === "video" && !d.webReady) throw new UploadError(`${d.filename} cannot play in every browser. Upload an H.264 MP4 version and use that instead.`);
  }
  for (const d of docs) {
    const files: [string, string][] =
      d.kind === "image"
        ? [...d.variants, d.thumb].filter(Boolean).map((f) => [f!.key, typeOfKey(f!.key)])
        : [[d.original.key, "video/mp4"], ...([d.poster, d.thumb].filter(Boolean).map((f) => [f!.key, typeOfKey(f!.key)]) as [string, string][])];
    const missing = files.filter(([k]) => !d.publicKeys.includes(k));
    for (const [key, type] of missing) await r2.copyToPublic(key, type);
    if (missing.length) await media.updateOne({ _id: d._id }, { $addToSet: { publicKeys: { $each: missing.map(([k]) => k) } } });
  }
}

/** Takes files that nothing live uses any more out of the public bucket. */
export async function prunePublic() {
  const usage = await usageMap();
  const media = await collections.media();
  const exposed = await media.find({ publicKeys: { $ne: [] } }).toArray();
  const b = r2.buckets().public;
  let removed = 0;
  for (const d of exposed) {
    if (usage.get(d._id)?.some((u) => u.live)) continue;
    await Promise.all(d.publicKeys.map((k) => r2.remove(b, k)));
    await media.updateOne({ _id: d._id }, { $set: { publicKeys: [] } });
    removed++;
  }
  return removed;
}

export async function deleteMedia(user: SessionUser, id: string) {
  const doc = await own(user, id);
  const used = (await usageMap()).get(id) ?? [];
  if (used.length) throw new UploadError(`This file is still used in ${used.map((u) => u.label).join(", ")}. Remove it there first.`);
  await discard(doc);
  await logActivity(user, "deleted", "media", id, doc.filename);
}
