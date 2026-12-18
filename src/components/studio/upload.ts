"use client";

import { abortUploadAction, beginUploadAction, completeUploadAction, signPartsAction, storedPartsAction } from "@/app/admin/_actions/media";
import type { MediaItem } from "@/lib/cms/items";
import { IMAGE_TYPES, IMAGE_WIDTHS, LIMITS, VIDEO_TYPES } from "@/lib/cms/model";

/**
 * Everything an upload needs happens here, in the editor's browser:
 * - images: web sizes and a thumbnail as WebP (no server image processing to pay for);
 * - videos: size, length, a poster frame, and checks that every browser can play it;
 * - transfer: straight to storage with signed URLs, large videos in parts that resume.
 */

type Derived = { name: string; blob: Blob; width: number; height: number };
type Prepared = { kind: "image" | "video"; width: number; height: number; duration: number | null; webReady: boolean; faststart: boolean | null; warnings: string[]; derived: Derived[] };

export type JobState = "waiting" | "preparing" | "uploading" | "finishing" | "done" | "error" | "cancelled";
export type JobView = { key: string; name: string; size: number; state: JobState; progress: number; error?: string; warnings: string[]; preview?: string; item?: MediaItem };

const mimeOf = (f: File) => (f.type === "" && /\.mov$/i.test(f.name) ? "video/quicktime" : f.type === "image/jpg" ? "image/jpeg" : f.type);
export const kindOf = (f: File): "image" | "video" | null => {
  const m = mimeOf(f);
  return (IMAGE_TYPES as readonly string[]).includes(m) ? "image" : (VIDEO_TYPES as readonly string[]).includes(m) ? "video" : null;
};

// ---------------------------------------------------------------- preparing

let webpOk: boolean | null = null;
async function encode(canvas: HTMLCanvasElement, quality = 0.82): Promise<{ blob: Blob; ext: "webp" | "jpg" }> {
  const as = (type: string) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, quality));
  if (webpOk !== false) {
    const b = await as("image/webp");
    webpOk = b?.type === "image/webp";
    if (b && webpOk) return { blob: b, ext: "webp" };
  }
  // Browsers that cannot write WebP get JPEG; every browser can show both.
  const j = await as("image/jpeg");
  if (!j) throw new Error("This browser could not prepare the picture.");
  return { blob: j, ext: "jpg" };
}

function draw(src: CanvasImageSource, sw: number, sh: number, width: number) {
  const w = Math.min(width, sw);
  const h = Math.round((sh / sw) * w);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, 0, 0, w, h);
  return c;
}

async function prepareImage(file: File): Promise<Prepared> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error("This picture could not be opened. Save it as JPG, PNG or WebP and try again.");
  });
  const { width, height } = bmp;
  if (width < 200 || height < 200) throw new Error("This picture is too small for the website (under 200 pixels).");
  const warnings = width < 1600 ? [`Only ${width} pixels wide: it may look soft on large screens.`] : [];
  const widths = [...new Set([...IMAGE_WIDTHS.filter((w) => w < width), Math.min(width, IMAGE_WIDTHS.at(-1)!)])].sort((a, b) => a - b);
  const derived: Derived[] = [];
  for (const w of widths) {
    const c = draw(bmp, width, height, w);
    const { blob, ext } = await encode(c);
    derived.push({ name: `w${w}.${ext}`, blob, width: c.width, height: c.height });
  }
  const t = draw(bmp, width, height, 480);
  const thumb = await encode(t, 0.75);
  derived.push({ name: `thumb.${thumb.ext}`, blob: thumb.blob, width: t.width, height: t.height });
  bmp.close();
  return { kind: "image", width, height, duration: null, webReady: true, faststart: null, warnings, derived };
}

/** Reads the MP4/MOV box list: where the index (moov) sits, and which codecs it names. */
async function inspectMp4(file: File) {
  let off = 0;
  let moov: { at: number; size: number } | null = null;
  let mdat = -1;
  for (let i = 0; i < 200 && off < file.size; i++) {
    const head = new DataView(await file.slice(off, off + 16).arrayBuffer());
    if (head.byteLength < 8) break;
    let size = head.getUint32(0);
    const type = String.fromCharCode(head.getUint8(4), head.getUint8(5), head.getUint8(6), head.getUint8(7));
    if (size === 1 && head.byteLength >= 16) size = Number(head.getBigUint64(8));
    if (size === 0) size = file.size - off;
    if (size < 8) break;
    if (type === "moov") moov = { at: off, size };
    if (type === "mdat" && mdat < 0) mdat = off;
    if (moov && mdat >= 0) break;
    off += size;
  }
  let codecs: string[] = [];
  if (moov) {
    const bytes = new Uint8Array(await file.slice(moov.at, moov.at + Math.min(moov.size, 8 * 1024 * 1024)).arrayBuffer());
    const text = new TextDecoder("latin1").decode(bytes);
    codecs = ["avc1", "avc3", "hvc1", "hev1", "av01", "vp09", "mp4a", "apcn", "apch", "ap4h"].filter((c) => text.includes(c));
  }
  return { faststart: moov && mdat >= 0 ? moov.at < mdat : null, codecs };
}

function once<K extends keyof HTMLVideoElementEventMap>(v: HTMLVideoElement, ev: K, ms: number) {
  return new Promise<void>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    v.addEventListener(ev, () => (clearTimeout(t), resolve()), { once: true });
    v.addEventListener("error", () => (clearTimeout(t), reject(new Error("decode"))), { once: true });
  });
}

async function prepareVideo(file: File): Promise<Prepared> {
  const { faststart, codecs } = await inspectMp4(file);
  const url = URL.createObjectURL(file);
  const v = document.createElement("video");
  v.muted = true;
  v.playsInline = true;
  v.preload = "auto";
  v.src = url;
  try {
    await once(v, "loadeddata", 30000).catch(() => {
      throw new Error("Your browser cannot play this video, so visitors' browsers may not either. Export it as an H.264 MP4 and upload that.");
    });
    const { videoWidth: width, videoHeight: height, duration } = v;
    if (!width || !height) throw new Error("No picture was found in this video.");
    v.currentTime = Math.min(1, (duration || 2) / 3);
    await once(v, "seeked", 15000).catch(() => {});
    const posterCanvas = draw(v, width, height, 1920);
    const poster = await encode(posterCanvas, 0.85);
    const t = draw(v, width, height, 480);
    const thumb = await encode(t, 0.75);
    const warnings: string[] = [];
    const h264 = codecs.some((c) => c === "avc1" || c === "avc3");
    const other = codecs.find((c) => ["hvc1", "hev1", "av01", "vp09", "apcn", "apch", "ap4h"].includes(c));
    let webReady = mimeOf(file) === "video/mp4" && (h264 || !other);
    if (mimeOf(file) !== "video/mp4") warnings.push("MOV files are kept as sources. Upload an H.264 MP4 export to use this video on the website.");
    if (other) {
      webReady = false;
      warnings.push(`This video uses ${other.startsWith("hv") || other.startsWith("he") ? "HEVC (H.265)" : other.startsWith("ap") ? "ProRes" : other.toUpperCase()}, which some browsers cannot play. Export as H.264 MP4 for the website.`);
    }
    if (faststart === false) warnings.push("Not optimised for streaming (“fast start” is off): it will wait to download before playing. Re-export with “Fast start” / “Web optimised” ticked.");
    if (file.size / Math.max(1, duration) > 2.5e6) warnings.push("High bitrate for the web: consider a lighter export (about 8–12 Mbps for 1080p).");
    return {
      kind: "video",
      width,
      height,
      duration: Number.isFinite(duration) ? Math.round(duration * 10) / 10 : null,
      webReady,
      faststart,
      warnings,
      derived: [
        { name: `poster.${poster.ext}`, blob: poster.blob, width: posterCanvas.width, height: posterCanvas.height },
        { name: `thumb.${thumb.ext}`, blob: thumb.blob, width: t.width, height: t.height },
      ],
    };
  } finally {
    v.removeAttribute("src");
    v.load();
    URL.revokeObjectURL(url);
  }
}

// ---------------------------------------------------------------- transfer

class Cancelled extends Error {}

function put(url: string, body: Blob, type: string, onProgress: (loaded: number) => void, signal: AbortSignal) {
  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    if (type) xhr.setRequestHeader("Content-Type", type);
    xhr.upload.onprogress = (e) => onProgress(e.loaded);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve(xhr.getResponseHeader("ETag") ?? "") : reject(new Error(`Storage refused the file (${xhr.status}).`)));
    xhr.onerror = () => reject(new Error("The connection dropped. Check the network and retry."));
    xhr.onabort = () => reject(new Cancelled());
    signal.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(body);
  });
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function withRetry<T>(fn: () => Promise<T>, signal: AbortSignal, tries = 4): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof Cancelled || signal.aborted || i >= tries) throw e;
      await sleep(800 * 2 ** i);
    }
  }
}

const resumeKey = (f: File) => `zs-upload:${f.name}:${f.size}:${f.lastModified}`;
type Saved = { id: string; parts: Record<number, string>; derivedDone: boolean };
const loadSaved = (f: File): Saved | null => {
  try {
    return JSON.parse(localStorage.getItem(resumeKey(f)) ?? "null");
  } catch {
    return null;
  }
};
const save = (f: File, s: Saved | null) => (s ? localStorage.setItem(resumeKey(f), JSON.stringify(s)) : localStorage.removeItem(resumeKey(f)));

const unwrap = <T extends object>(r: ({ ok: true } & T) | { ok: false; error: string }): T => {
  if (!r.ok) throw new Error(r.error);
  return r;
};

/** One file: prepare, send, confirm. Cancel and retry are safe at any point. */
export class UploadJob {
  view: JobView;
  private abort = new AbortController();
  private prepared: Prepared | null = null;
  private mediaId: string | null = null;

  constructor(
    readonly file: File,
    readonly folder: string | null,
    private emit: (v: JobView) => void,
  ) {
    this.view = { key: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`, name: file.name, size: file.size, state: "waiting", progress: 0, warnings: [] };
  }

  private set(p: Partial<JobView>) {
    this.view = { ...this.view, ...p };
    this.emit(this.view);
  }

  async run() {
    this.abort = new AbortController();
    const signal = this.abort.signal;
    const file = this.file;
    try {
      const kind = kindOf(file);
      if (!kind) throw new Error("Only JPG, PNG and WebP pictures and MP4 or MOV videos can be uploaded.");
      if (file.size > LIMITS[kind]) throw new Error(`Files of this kind must be under ${Math.round(LIMITS[kind] / 1e6)} MB.`);
      this.set({ state: "preparing", progress: 0, error: undefined });
      this.prepared ??= kind === "image" ? await prepareImage(file) : await prepareVideo(file);
      const p = this.prepared;
      const thumb = p.derived.find((d) => d.name.startsWith("thumb"));
      if (thumb && !this.view.preview) this.set({ preview: URL.createObjectURL(thumb.blob) });
      this.set({ warnings: p.warnings, state: "uploading" });
      if (signal.aborted) throw new Cancelled();

      // An earlier attempt at this same file may still be resumable.
      const saved = loadSaved(file);
      let stored: { part: number; etag: string; size: number }[] = [];
      let start: Awaited<ReturnType<typeof beginUploadAction>> | null = null;
      if (saved) {
        const r = saved.derivedDone ? await storedPartsAction(saved.id) : null;
        if (r?.ok && r.parts) {
          this.mediaId = saved.id;
          stored = r.parts;
        } else {
          // Not resumable: clear the old attempt and start again.
          await abortUploadAction(saved.id).catch(() => {});
          save(file, null);
        }
      }

      const derivedBytes = p.derived.reduce((n, d) => n + d.blob.size, 0);
      const total = file.size + derivedBytes;
      const done = new Map<string, number>();
      const report = () => this.set({ progress: Math.min(0.99, [...done.values()].reduce((a, b) => a + b, 0) / total) });

      let derivedUrls: { name: string; url: string }[];
      let original: { multipart: false; url: string } | { multipart: true; partSize: number; parts: number };
      if (this.mediaId && saved?.derivedDone) {
        // Resuming: the record exists; ask again only for what is missing.
        original = { multipart: true, partSize: LIMITS.partSize, parts: Math.ceil(file.size / LIMITS.partSize) };
        derivedUrls = [];
      } else {
        start = await beginUploadAction({
          filename: file.name,
          mime: mimeOf(file),
          size: file.size,
          kind,
          width: p.width,
          height: p.height,
          duration: p.duration,
          webReady: p.webReady,
          faststart: p.faststart,
          folder: this.folder,
          derived: p.derived.map((d) => ({ name: d.name, width: d.width, height: d.height, size: d.blob.size })),
        });
        const s = unwrap(start);
        this.mediaId = s.id;
        derivedUrls = s.derived;
        original = s.original;
        if (original.multipart) save(file, { id: s.id, parts: {}, derivedDone: false });
      }
      const id = this.mediaId!;

      for (const d of derivedUrls) {
        const blob = p.derived.find((x) => x.name === d.name)!.blob;
        await withRetry(() => put(d.url, blob, blob.type, (n) => (done.set(d.name, n), report()), signal), signal);
        done.set(d.name, blob.size);
      }
      if (original.multipart && derivedUrls.length) save(file, { id, parts: {}, derivedDone: true });

      let parts: { part: number; etag: string }[] | null = null;
      if (original.multipart) {
        const count = original.parts;
        const size = original.partSize;
        const state: Saved = loadSaved(file) ?? { id, parts: {}, derivedDone: true };
        for (const s of stored) if (s.size === Math.min(size, file.size - (s.part - 1) * size)) state.parts[s.part] = s.etag;
        Object.keys(state.parts).forEach((k) => done.set(`p${k}`, Math.min(size, file.size - (Number(k) - 1) * size)));
        done.set("derived", derivedBytes);
        report();
        const todo = Array.from({ length: count }, (_, i) => i + 1).filter((n) => !state.parts[n]);
        let cursor = 0;
        const worker = async () => {
          while (cursor < todo.length) {
            const n = todo[cursor++]!;
            const etag = await withRetry(
              async () => {
                const { urls } = unwrap(await signPartsAction(id, [n]));
                const from = (n - 1) * size;
                return put(urls[0]!.url, file.slice(from, Math.min(file.size, from + size)), "", (b) => (done.set(`p${n}`, b), report()), signal);
              },
              signal,
            );
            state.parts[n] = etag;
            save(file, state);
          }
        };
        await Promise.all(Array.from({ length: Math.min(4, todo.length) }, worker));
        parts = Object.entries(state.parts).map(([k, etag]) => ({ part: Number(k), etag }));
      } else {
        const url = original.url;
        await withRetry(() => put(url, file, mimeOf(file), (n) => (done.set("original", n), report()), signal), signal);
      }

      this.set({ state: "finishing", progress: 0.995 });
      const { item } = unwrap(await completeUploadAction(id, parts));
      save(file, null);
      this.set({ state: "done", progress: 1, item });
      return item;
    } catch (e) {
      if (e instanceof Cancelled || signal.aborted) {
        this.set({ state: "cancelled" });
        return null;
      }
      this.set({ state: "error", error: (e as Error).message || "Upload failed." });
      return null;
    }
  }

  /** Stops the transfer and removes whatever arrived, so nothing half-uploaded is left behind. */
  async cancel() {
    this.abort.abort();
    this.set({ state: "cancelled" });
    save(this.file, null);
    if (this.mediaId) await abortUploadAction(this.mediaId).catch(() => {});
    this.mediaId = null;
  }
}
