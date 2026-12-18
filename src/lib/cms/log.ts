import "server-only";
import { randomUUID } from "node:crypto";
import type { SessionUser } from "./auth";
import { collections } from "./db";
import type { Entity } from "./types";

export async function logActivity(user: SessionUser | null, action: string, entity: Entity, entityId: string, label: string) {
  await (await collections.activity()).insertOne({
    _id: randomUUID(),
    at: new Date(),
    userId: user?._id ?? null,
    userName: user?.name ?? "System",
    action,
    entity,
    entityId,
    label: label.slice(0, 200),
  });
}

/** Keeps a copy of every published version, so an earlier one can be restored. */
export async function saveVersion(user: SessionUser | null, entity: Entity, entityId: string, rev: number, content: unknown) {
  const versions = await collections.versions();
  await versions.insertOne({ _id: randomUUID(), entity, entityId, rev, content, at: new Date(), by: user?._id ?? null, byName: user?.name ?? "System" });
  // The 30 most recent per item are plenty and keep the free database tier small.
  const old = await versions.find({ entity, entityId }, { projection: { _id: 1 } }).sort({ at: -1 }).skip(30).toArray();
  if (old.length) await versions.deleteMany({ _id: { $in: old.map((o) => o._id) } });
}

export async function listVersions(entity: Entity, entityId: string) {
  return (await collections.versions()).find({ entity, entityId }, { projection: { content: 0 } }).sort({ at: -1 }).limit(30).toArray();
}

export async function getVersion(id: string) {
  return (await collections.versions()).findOne({ _id: id });
}

export const stamp = (user: SessionUser | null) => ({ updatedAt: new Date(), updatedBy: user?._id ?? null });
export const created = (user: SessionUser | null) => ({ createdAt: new Date(), createdBy: user?._id ?? null, ...stamp(user) });
