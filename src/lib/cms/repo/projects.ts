import "server-only";
import { randomUUID } from "node:crypto";
import type { SessionUser } from "../auth";
import { collections } from "../db";
import { created, getVersion, logActivity, saveVersion, stamp } from "../log";
import { collectIds, makePublic, prunePublic } from "../media";
import { emptyProject, slugify, type ProjectContent } from "../model";
import { refreshSite } from "../revalidate";
import { projectContentSchema } from "../schemas";
import type { ProjectDoc } from "../types";

export class ContentError extends Error {}

const RESERVED = new Set(["new", "admin", "preview", "page"]);

async function freeSlug(base: string, except?: string) {
  const projects = await collections.projects();
  const root = slugify(base) || "project";
  for (let n = 1; n < 500; n++) {
    const slug = n === 1 ? root : `${root}-${n}`;
    if (RESERVED.has(slug)) continue;
    const taken = await projects.findOne({ _id: { $ne: except ?? "" }, $or: [{ slug }, { publishedSlug: slug }] }, { projection: { _id: 1 } });
    if (!taken) return slug;
  }
  throw new ContentError("Could not find a free address for this project.");
}

export async function listProjects(opts: { trash?: boolean } = {}) {
  return (await collections.projects())
    .find(opts.trash ? { deletedAt: { $ne: null } } : { deletedAt: null })
    .sort({ order: 1, createdAt: 1 })
    .toArray();
}

export async function getProject(id: string) {
  return (await collections.projects()).findOne({ _id: id });
}

export async function createProject(user: SessionUser, title: string, from?: ProjectContent) {
  const projects = await collections.projects();
  const last = await projects.find({}).sort({ order: -1 }).limit(1).next();
  const slug = await freeSlug(title);
  const draft: ProjectContent = from
    ? { ...structuredClone(from), title, slug, clientApproved: false, rightsConfirmed: false }
    : emptyProject(title, slug);
  const doc: ProjectDoc = {
    _id: randomUUID(),
    slug,
    publishedSlug: null,
    status: "draft",
    placeholder: false,
    order: (last?.order ?? 0) + 1,
    draft,
    published: null,
    rev: 1,
    publishedRev: null,
    publishedAt: null,
    publishedBy: null,
    deletedAt: null,
    ...created(user),
  };
  await projects.insertOne(doc);
  await logActivity(user, from ? "duplicated" : "created", "project", doc._id, title);
  return doc;
}

export async function duplicateProject(user: SessionUser, id: string) {
  const p = await getProject(id);
  if (!p) throw new ContentError("Project not found.");
  return createProject(user, `${p.draft.title} (copy)`, p.draft);
}

/**
 * Saves the draft only; the live site keeps showing the published copy.
 * `rev` guards against two people overwriting each other's work.
 */
export async function saveDraft(user: SessionUser, id: string, input: unknown, rev: number) {
  const parsed = projectContentSchema.safeParse(input);
  if (!parsed.success) throw new ContentError(parsed.error.issues[0]?.message ?? "Some fields are not valid.");
  const content = parsed.data as ProjectContent;
  const projects = await collections.projects();
  const clash = await projects.findOne({ _id: { $ne: id }, $or: [{ slug: content.slug }, { publishedSlug: content.slug }] }, { projection: { _id: 1 } });
  if (clash || RESERVED.has(content.slug)) throw new ContentError("Another project already uses this address. Choose a different one.");
  const res = await projects.findOneAndUpdate(
    { _id: id, rev, deletedAt: null },
    { $set: { draft: content, slug: content.slug, ...stamp(user) }, $inc: { rev: 1 } },
    { returnDocument: "after" },
  );
  if (!res) {
    const now = await getProject(id);
    if (!now) throw new ContentError("This project no longer exists.");
    throw new ContentError("Someone else saved this project since you opened it. Reload to see their changes.");
  }
  return res;
}

function problemsBeforePublish(p: ProjectDoc): string[] {
  const d = p.draft;
  const out: string[] = [];
  if (!p.placeholder && !d.clientApproved) out.push("Confirm the client has approved this project for the website.");
  if (!p.placeholder && !d.rightsConfirmed) out.push("Confirm the media and music may be used on the website.");
  if (!d.cover && !d.mainVideo && !p.sample) out.push("Add a cover image (or a main video, whose poster becomes the cover).");
  if (!d.services.length) out.push("Choose at least one service.");
  if (d.blocks.some((b) => b.items.some((i) => !i))) out.push("Fill or remove the empty gallery slots.");
  return out;
}

export async function publishProject(user: SessionUser, id: string) {
  const p = await getProject(id);
  if (!p || p.deletedAt) throw new ContentError("Project not found.");
  const problems = problemsBeforePublish(p);
  if (problems.length) throw new ContentError(problems.join(" "));
  // Copy files first: if that fails, nothing live has changed.
  await makePublic(collectIds(p.draft));
  const projects = await collections.projects();
  const res = await projects.updateOne(
    { _id: id, rev: p.rev },
    {
      $set: {
        published: p.draft,
        publishedRev: p.rev,
        publishedSlug: p.draft.slug,
        status: "published",
        publishedAt: new Date(),
        publishedBy: user._id,
        ...stamp(user),
      },
    },
  );
  if (!res.modifiedCount) throw new ContentError("The project changed while publishing. Try again.");
  // An address that changed keeps working, by redirect.
  const redirects = await collections.redirects();
  if (p.publishedSlug && p.publishedSlug !== p.draft.slug) await redirects.updateOne({ _id: p.publishedSlug }, { $set: { projectId: id, at: new Date() } }, { upsert: true });
  await redirects.deleteOne({ _id: p.draft.slug });
  await saveVersion(user, "project", id, p.rev, p.draft);
  await logActivity(user, "published", "project", id, p.draft.title);
  refreshSite("cms:projects", "cms:services", "cms:settings", "cms:bts");
  await prunePublic();
}

async function setStatus(user: SessionUser, id: string, set: Partial<ProjectDoc>, action: string) {
  const projects = await collections.projects();
  const p = await projects.findOneAndUpdate({ _id: id }, { $set: { ...set, ...stamp(user) } }, { returnDocument: "after" });
  if (!p) throw new ContentError("Project not found.");
  await logActivity(user, action, "project", id, p.draft.title);
  refreshSite("cms:projects", "cms:services", "cms:settings", "cms:bts");
  await prunePublic();
  return p;
}

export const unpublishProject = (user: SessionUser, id: string) => setStatus(user, id, { status: "draft", publishedSlug: null }, "unpublished");
export const archiveProject = (user: SessionUser, id: string) => setStatus(user, id, { status: "archived", publishedSlug: null }, "archived");
export const unarchiveProject = (user: SessionUser, id: string) => setStatus(user, id, { status: "draft" }, "restored from archive");
export const trashProject = (user: SessionUser, id: string) => setStatus(user, id, { status: "archived", publishedSlug: null, deletedAt: new Date() }, "moved to trash");
export const untrashProject = (user: SessionUser, id: string) => setStatus(user, id, { deletedAt: null }, "restored from trash");

/** Permanent. Only for projects already in the trash; their files stay in the media library. */
export async function deleteProject(user: SessionUser, id: string) {
  const p = await getProject(id);
  if (!p?.deletedAt) throw new ContentError("Move the project to the trash first.");
  await (await collections.projects()).deleteOne({ _id: id });
  await (await collections.versions()).deleteMany({ entity: "project", entityId: id });
  await (await collections.redirects()).deleteMany({ projectId: id });
  const settings = await collections.settings();
  await settings.updateOne({ _id: "site" }, { $pull: { featured: id } });
  await logActivity(user, "deleted permanently", "project", id, p.draft.title);
  refreshSite("cms:projects", "cms:settings");
}

export async function discardDraft(user: SessionUser, id: string) {
  const p = await getProject(id);
  if (!p?.published) throw new ContentError("There is no published version to go back to.");
  await (await collections.projects()).updateOne({ _id: id }, { $set: { draft: p.published, slug: p.published.slug, ...stamp(user) }, $inc: { rev: 1 } });
  await logActivity(user, "discarded changes", "project", id, p.draft.title);
}

export async function restoreProjectVersion(user: SessionUser, id: string, versionId: string) {
  const v = await getVersion(versionId);
  if (!v || v.entity !== "project" || v.entityId !== id) throw new ContentError("Version not found.");
  const content = projectContentSchema.parse(v.content) as ProjectContent;
  content.slug = await freeSlug(content.slug, id);
  await (await collections.projects()).updateOne({ _id: id }, { $set: { draft: content, slug: content.slug, ...stamp(user) }, $inc: { rev: 1 } });
  await logActivity(user, "restored an earlier version of", "project", id, content.title);
}

/** Display order. Project numbers follow it. */
export async function reorderProjects(user: SessionUser, ids: string[]) {
  const projects = await collections.projects();
  await projects.bulkWrite(ids.map((_id, i) => ({ updateOne: { filter: { _id }, update: { $set: { order: i + 1 } } } })));
  await logActivity(user, "reordered", "project", "-", `${ids.length} projects`);
  refreshSite("cms:projects", "cms:settings");
}

export const hasUnpublishedChanges = (p: ProjectDoc) => p.status === "published" && p.publishedRev !== p.rev;
export const problemsFor = problemsBeforePublish;
