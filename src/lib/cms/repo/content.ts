import "server-only";
import { randomUUID } from "node:crypto";
import type { SessionUser } from "../auth";
import { collections } from "../db";
import { created, getVersion, logActivity, saveVersion, stamp } from "../log";
import { collectIds, makePublic, prunePublic } from "../media";
import {
  DEFAULT_CATEGORIES,
  emptyBts,
  emptyService,
  emptyShowreel,
  REEL_RATIOS,
  SERVICES,
  slugify,
  type BtsContent,
  type ServiceContent,
  type ShowreelContent,
} from "../model";
import { refreshSite } from "../revalidate";
import { btsContentSchema, serviceContentSchema, showreelContentSchema, teamSchema } from "../schemas";
import type { BtsDoc, ServiceDoc, ShowreelDoc, TeamDoc } from "../types";
import { ContentError } from "./projects";

const firstIssue = (e: { issues: { message: string }[] }) => e.issues[0]?.message ?? "Some fields are not valid.";

// ---------------------------------------------------------------- behind the scenes

export async function listBts(opts: { trash?: boolean } = {}) {
  return (await collections.bts()).find(opts.trash ? { deletedAt: { $ne: null } } : { deletedAt: null }).sort({ order: 1 }).toArray();
}
export const getBts = async (id: string) => (await collections.bts()).findOne({ _id: id });

export async function createBts(user: SessionUser, init?: Partial<BtsContent>) {
  const bts = await collections.bts();
  const last = await bts.find({}).sort({ order: -1 }).limit(1).next();
  const doc: BtsDoc = {
    _id: randomUUID(),
    status: "draft",
    order: (last?.order ?? 0) + 1,
    draft: { ...emptyBts(), ...init },
    published: null,
    rev: 1,
    publishedRev: null,
    publishedAt: null,
    publishedBy: null,
    deletedAt: null,
    ...created(user),
  };
  await bts.insertOne(doc);
  await logActivity(user, "created", "bts", doc._id, doc.draft.title);
  return doc;
}

export async function saveBts(user: SessionUser, id: string, input: unknown, rev: number) {
  const parsed = btsContentSchema.safeParse(input);
  if (!parsed.success) throw new ContentError(firstIssue(parsed.error));
  const res = await (await collections.bts()).findOneAndUpdate({ _id: id, rev }, { $set: { draft: parsed.data, ...stamp(user) }, $inc: { rev: 1 } }, { returnDocument: "after" });
  if (!res) throw new ContentError("Someone else saved this since you opened it. Reload to see their changes.");
  return res;
}

export async function publishBts(user: SessionUser, id: string) {
  const b = await getBts(id);
  if (!b || b.deletedAt) throw new ContentError("Not found.");
  if (!b.draft.media.length && !b.draft.cover) throw new ContentError("Add at least one photo or video.");
  await makePublic(collectIds(b.draft));
  await (await collections.bts()).updateOne({ _id: id }, { $set: { published: b.draft, publishedRev: b.rev, status: "published", publishedAt: new Date(), publishedBy: user._id, ...stamp(user) } });
  await saveVersion(user, "bts", id, b.rev, b.draft);
  await logActivity(user, "published", "bts", id, b.draft.title);
  refreshSite("cms:bts");
  await prunePublic();
}

export async function setBtsStatus(user: SessionUser, id: string, status: "draft" | "archived", trash?: boolean) {
  const b = await (await collections.bts()).findOneAndUpdate(
    { _id: id },
    { $set: { status, ...(trash !== undefined && { deletedAt: trash ? new Date() : null }), ...stamp(user) } },
    { returnDocument: "after" },
  );
  if (!b) throw new ContentError("Not found.");
  await logActivity(user, trash ? "moved to trash" : status === "archived" ? "archived" : "unpublished", "bts", id, b.draft.title);
  refreshSite("cms:bts");
  await prunePublic();
}

export async function deleteBts(user: SessionUser, id: string) {
  const b = await getBts(id);
  if (!b?.deletedAt) throw new ContentError("Move it to the trash first.");
  await (await collections.bts()).deleteOne({ _id: id });
  await (await collections.versions()).deleteMany({ entity: "bts", entityId: id });
  await logActivity(user, "deleted permanently", "bts", id, b.draft.title);
}

export async function reorderBts(user: SessionUser, ids: string[]) {
  await (await collections.bts()).bulkWrite(ids.map((_id, i) => ({ updateOne: { filter: { _id }, update: { $set: { order: i + 1 } } } })));
  await logActivity(user, "reordered", "bts", "-", `${ids.length} items`);
  refreshSite("cms:bts");
}

// ---------------------------------------------------------------- services

export async function getService(slug: string): Promise<ServiceDoc> {
  if (!SERVICES.some((s) => s.slug === slug)) throw new ContentError("Unknown service.");
  const col = await collections.services();
  const doc = await col.findOne({ _id: slug });
  if (doc) return doc;
  const fresh: ServiceDoc = { _id: slug, draft: emptyService(), published: null, rev: 1, publishedRev: null, publishedAt: null, publishedBy: null, ...created(null) };
  await col.updateOne({ _id: slug }, { $setOnInsert: fresh }, { upsert: true });
  return (await col.findOne({ _id: slug }))!;
}

export async function saveService(user: SessionUser, slug: string, input: unknown, rev: number) {
  const parsed = serviceContentSchema.safeParse(input);
  if (!parsed.success) throw new ContentError(firstIssue(parsed.error));
  await getService(slug);
  const res = await (await collections.services()).findOneAndUpdate({ _id: slug, rev }, { $set: { draft: parsed.data as ServiceContent, ...stamp(user) }, $inc: { rev: 1 } }, { returnDocument: "after" });
  if (!res) throw new ContentError("Someone else saved this since you opened it. Reload to see their changes.");
  return res;
}

export async function publishService(user: SessionUser, slug: string) {
  const s = await getService(slug);
  await makePublic(collectIds(s.draft));
  await (await collections.services()).updateOne({ _id: slug }, { $set: { published: s.draft, publishedRev: s.rev, publishedAt: new Date(), publishedBy: user._id, ...stamp(user) } });
  await saveVersion(user, "service", slug, s.rev, s.draft);
  await logActivity(user, "published", "service", slug, slug);
  refreshSite("cms:services");
  await prunePublic();
}

/** Goes back to the original built-in pictures for this service. */
export async function resetService(user: SessionUser, slug: string) {
  await getService(slug);
  await (await collections.services()).updateOne({ _id: slug }, { $set: { published: null, publishedRev: null, ...stamp(user) } });
  await logActivity(user, "reset to the built-in media", "service", slug, slug);
  refreshSite("cms:services");
  await prunePublic();
}

// ---------------------------------------------------------------- showreel

export async function getShowreel(): Promise<ShowreelDoc> {
  const col = await collections.showreel();
  const doc = await col.findOne({ _id: "showreel" });
  if (doc) return doc;
  const fresh: ShowreelDoc = { _id: "showreel", draft: emptyShowreel(), published: null, rev: 1, publishedRev: null, publishedAt: null, publishedBy: null, ...created(null) };
  await col.updateOne({ _id: "showreel" }, { $setOnInsert: fresh }, { upsert: true });
  return (await col.findOne({ _id: "showreel" }))!;
}

export async function saveShowreel(user: SessionUser, input: unknown, rev: number) {
  const parsed = showreelContentSchema.safeParse(input);
  if (!parsed.success) throw new ContentError(firstIssue(parsed.error));
  await getShowreel();
  const res = await (await collections.showreel()).findOneAndUpdate({ _id: "showreel", rev }, { $set: { draft: parsed.data as ShowreelContent, ...stamp(user) }, $inc: { rev: 1 } }, { returnDocument: "after" });
  if (!res) throw new ContentError("Someone else saved the showreel since you opened it. Reload to see their changes.");
  return res;
}

/** The hero's geometry depends on these shapes, so a wrong file is refused rather than published. */
export async function checkShowreel(content: ShowreelContent) {
  const ids = [content.wide?.id, content.tall?.id, content.film?.id].filter(Boolean) as string[];
  const docs = await (await collections.media()).find({ _id: { $in: ids } }).toArray();
  const get = (id?: string) => docs.find((d) => d._id === id);
  const problems: string[] = [];
  const near = (a: number, b: number) => Math.abs(a / b - 1) < 0.015;
  const wide = get(content.wide?.id);
  const tall = get(content.tall?.id);
  const film = get(content.film?.id);
  if (content.wide && (!wide || wide.kind !== "video" || !near(wide.width / wide.height, REEL_RATIOS.wide)))
    problems.push(`The landscape showreel must be a video at 1644 × 960 (or the same shape)${wide ? `; this one is ${wide.width} × ${wide.height}` : ""}.`);
  if (content.tall && (!tall || tall.kind !== "video" || !near(tall.width / tall.height, REEL_RATIOS.tall)))
    problems.push(`The portrait showreel must be a 9:16 video${tall ? `; this one is ${tall.width} × ${tall.height}` : ""}.`);
  if (content.film && (!film || film.kind !== "video")) problems.push("The full-screen film must be a video.");
  return problems;
}

export async function publishShowreel(user: SessionUser) {
  const s = await getShowreel();
  const problems = await checkShowreel(s.draft);
  if (problems.length) throw new ContentError(problems.join(" "));
  await makePublic(collectIds(s.draft));
  await (await collections.showreel()).updateOne({ _id: "showreel" }, { $set: { published: s.draft, publishedRev: s.rev, publishedAt: new Date(), publishedBy: user._id, ...stamp(user) } });
  await saveVersion(user, "showreel", "showreel", s.rev, s.draft);
  await logActivity(user, "published", "showreel", "showreel", "Showreel");
  refreshSite("cms:showreel");
  await prunePublic();
}

/** Puts an earlier published showreel live again, after the same checks. */
export async function restoreShowreel(user: SessionUser, versionId: string) {
  const v = await getVersion(versionId);
  if (!v || v.entity !== "showreel") throw new ContentError("Version not found.");
  const content = showreelContentSchema.parse(v.content) as ShowreelContent;
  await getShowreel();
  await (await collections.showreel()).updateOne({ _id: "showreel" }, { $set: { draft: content, ...stamp(user) }, $inc: { rev: 1 } });
  await publishShowreel(user);
}

export async function resetShowreel(user: SessionUser) {
  await getShowreel();
  await (await collections.showreel()).updateOne({ _id: "showreel" }, { $set: { published: null, publishedRev: null, ...stamp(user) } });
  await logActivity(user, "reset to the built-in showreel", "showreel", "showreel", "Showreel");
  refreshSite("cms:showreel");
  await prunePublic();
}

export async function restoreVersionToDraft(user: SessionUser, entity: "bts" | "service", id: string, versionId: string) {
  const v = await getVersion(versionId);
  if (!v || v.entity !== entity || v.entityId !== id) throw new ContentError("Version not found.");
  if (entity === "bts") {
    const c = btsContentSchema.parse(v.content);
    await (await collections.bts()).updateOne({ _id: id }, { $set: { draft: c, ...stamp(user) }, $inc: { rev: 1 } });
  } else {
    const c = serviceContentSchema.parse(v.content) as ServiceContent;
    await (await collections.services()).updateOne({ _id: id }, { $set: { draft: c, ...stamp(user) }, $inc: { rev: 1 } });
  }
  await logActivity(user, "restored an earlier version of", entity, id, id);
}

// ---------------------------------------------------------------- team

export const listTeam = async () => (await collections.team()).find({}).sort({ order: 1 }).toArray();

export async function saveTeamMember(user: SessionUser, id: string | null, input: unknown) {
  const parsed = teamSchema.safeParse(input);
  if (!parsed.success) throw new ContentError(firstIssue(parsed.error));
  const data = parsed.data;
  const team = await collections.team();
  // A visible member's photo is on the live site at once, so it must be public first.
  if (data.visible && data.photo) await makePublic([data.photo.id]);
  if (id) {
    const res = await team.updateOne({ _id: id }, { $set: { ...data, ...stamp(user) } });
    if (!res.matchedCount) throw new ContentError("Team member not found.");
  } else {
    const last = await team.find({}).sort({ order: -1 }).limit(1).next();
    const doc: TeamDoc = { _id: randomUUID(), order: (last?.order ?? 0) + 1, ...data, ...created(user) };
    await team.insertOne(doc);
    id = doc._id;
  }
  await logActivity(user, "saved", "team", id, data.name);
  refreshSite("cms:team");
  await prunePublic();
  return id;
}

export async function deleteTeamMember(user: SessionUser, id: string) {
  const t = await (await collections.team()).findOneAndDelete({ _id: id });
  if (t) await logActivity(user, "removed", "team", id, t.name);
  refreshSite("cms:team");
  await prunePublic();
}

export async function reorderTeam(user: SessionUser, ids: string[]) {
  await (await collections.team()).bulkWrite(ids.map((_id, i) => ({ updateOne: { filter: { _id }, update: { $set: { order: i + 1 } } } })));
  refreshSite("cms:team");
}

// ---------------------------------------------------------------- featured projects

export async function getFeatured() {
  return (await (await collections.settings()).findOne({ _id: "site" }))?.featured ?? [];
}

export async function setFeatured(user: SessionUser, ids: string[]) {
  const unique = [...new Set(ids)];
  if (unique.length > 4) throw new ContentError("Choose up to four projects.");
  const live = await (await collections.projects()).countDocuments({ _id: { $in: unique }, status: "published", deletedAt: null });
  if (live !== unique.length) throw new ContentError("Only published projects can be featured.");
  await (await collections.settings()).updateOne({ _id: "site" }, { $set: { featured: unique, updatedAt: new Date(), updatedBy: user._id } }, { upsert: true });
  await logActivity(user, "updated", "featured", "site", `${unique.length} featured projects`);
  refreshSite("cms:settings");
}

// ---------------------------------------------------------------- categories

export async function listCategories() {
  const col = await collections.categories();
  if (!(await col.estimatedDocumentCount()))
    await col.insertMany(DEFAULT_CATEGORIES.map((name, i) => ({ _id: randomUUID(), slug: slugify(name), name, order: i + 1 })), { ordered: false }).catch(() => {});
  return col.find({}).sort({ order: 1 }).toArray();
}

export async function addCategory(user: SessionUser, name: string) {
  const clean = name.trim().slice(0, 60);
  if (!clean) throw new ContentError("Add a name.");
  const col = await collections.categories();
  const last = await col.find({}).sort({ order: -1 }).limit(1).next();
  try {
    await col.insertOne({ _id: randomUUID(), slug: slugify(clean), name: clean, order: (last?.order ?? 0) + 1 });
  } catch {
    throw new ContentError("That category already exists.");
  }
  await logActivity(user, "added", "category", clean, clean);
}

export async function renameCategory(user: SessionUser, id: string, name: string) {
  const clean = name.trim().slice(0, 60);
  if (!clean) throw new ContentError("Add a name.");
  const col = await collections.categories();
  const old = await col.findOne({ _id: id });
  if (!old) throw new ContentError("Category not found.");
  await col.updateOne({ _id: id }, { $set: { name: clean } });
  // Projects store category names, so rename them there too (drafts and live).
  const projects = await collections.projects();
  await projects.updateMany({ "draft.categories": old.name }, { $set: { "draft.categories.$": clean } });
  await projects.updateMany({ "published.categories": old.name }, { $set: { "published.categories.$": clean } });
  await logActivity(user, "renamed", "category", id, `${old.name} → ${clean}`);
  refreshSite("cms:projects");
}

export async function removeCategory(user: SessionUser, id: string) {
  const col = await collections.categories();
  const old = await col.findOne({ _id: id });
  if (!old) return;
  const used = await (await collections.projects()).countDocuments({ $or: [{ "draft.categories": old.name }, { "published.categories": old.name }] });
  if (used) throw new ContentError(`${used} project${used === 1 ? " uses" : "s use"} this category. Change them first.`);
  await col.deleteOne({ _id: id });
  await logActivity(user, "removed", "category", id, old.name);
}

export async function recentActivity(limit = 12) {
  return (await collections.activity()).find({}).sort({ at: -1 }).limit(limit).toArray();
}
