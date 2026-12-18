import "server-only";
import type { Filter } from "mongodb";
import { collections } from "./db";
import { usageMap, type Usage } from "./media";
import { signGet } from "./storage";
import type { MediaDoc } from "./types";

/** A library file as the studio's browser code sees it: signed, short-lived URLs only. */
export type MediaItem = {
  id: string;
  kind: "image" | "video";
  status: MediaDoc["status"];
  filename: string;
  width: number;
  height: number;
  duration: number | null;
  size: number;
  alt: string;
  caption: string;
  folder: string | null;
  thumb: string | null;
  /** A large view: the biggest image size, or the video file itself. */
  view: string | null;
  poster: string | null;
  webReady: boolean;
  faststart: boolean | null;
  live: boolean;
  createdAt: string;
  usage?: Usage[];
};

export async function toItems(docs: MediaDoc[], usage?: Map<string, Usage[]>): Promise<MediaItem[]> {
  return Promise.all(
    docs.map(async (d) => {
      const big = d.kind === "image" ? d.variants.at(-1)?.key : d.original.key;
      const [thumb, view, poster] = await Promise.all([
        d.thumb ? signGet(d.thumb.key) : null,
        d.status === "ready" && big ? signGet(big) : null,
        d.poster ? signGet(d.poster.key) : null,
      ]);
      return {
        id: d._id,
        kind: d.kind,
        status: d.status,
        filename: d.filename,
        width: d.width,
        height: d.height,
        duration: d.duration,
        size: d.size,
        alt: d.alt,
        caption: d.caption,
        folder: d.folder,
        thumb,
        view,
        poster,
        webReady: d.webReady,
        faststart: d.faststart,
        live: d.publicKeys.length > 0,
        createdAt: d.createdAt.toISOString(),
        ...(usage && { usage: usage.get(d._id) ?? [] }),
      };
    }),
  );
}

export async function mediaItems(ids: Iterable<string>) {
  const list = [...new Set(ids)];
  if (!list.length) return [];
  return toItems(await (await collections.media()).find({ _id: { $in: list } }).toArray());
}

export type LibraryQuery = { q?: string; kind?: "image" | "video" | ""; folder?: string; unused?: boolean; page?: number; withUsage?: boolean };
export const PAGE = 48;

export async function library(query: LibraryQuery) {
  const filter: Filter<MediaDoc> = { status: "ready" };
  if (query.kind) filter.kind = query.kind;
  if (query.folder) filter.folder = query.folder;
  if (query.q?.trim()) {
    const rx = new RegExp(query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").slice(0, 80), "i");
    filter.$or = [{ filename: rx }, { alt: rx }, { caption: rx }, { folder: rx }];
  }
  const media = await collections.media();
  const usage = query.unused || query.withUsage ? await usageMap() : undefined;
  if (query.unused && usage) filter._id = { $nin: [...usage.keys()] };
  const page = Math.max(0, query.page ?? 0);
  const [docs, total, folders] = await Promise.all([
    media.find(filter).sort({ createdAt: -1 }).skip(page * PAGE).limit(PAGE).toArray(),
    media.countDocuments(filter),
    media.distinct("folder", { status: "ready" }),
  ]);
  return { items: await toItems(docs, usage), total, page, pages: Math.ceil(total / PAGE), folders: (folders.filter(Boolean) as string[]).sort() };
}
