"use server";

import { z } from "zod";
import { act } from "@/lib/cms/act";
import { requireUser } from "@/lib/cms/auth";
import { listVersions } from "@/lib/cms/log";
import * as repo from "@/lib/cms/repo/projects";
import { uuid } from "@/lib/cms/schemas";

const id = (v: unknown) => uuid.parse(v);

export async function createProjectAction(title: string) {
  return act(async () => {
    const user = await requireUser();
    const doc = await repo.createProject(user, z.string().trim().min(1, "Add a title.").max(120).parse(title));
    return { id: doc._id };
  });
}

export async function saveProjectAction(projectId: string, content: unknown, rev: number) {
  return act(async () => {
    const doc = await repo.saveDraft(await requireUser(), id(projectId), content, z.number().int().parse(rev));
    return { rev: doc.rev, savedAt: doc.updatedAt.toISOString(), slug: doc.slug };
  });
}

export async function publishProjectAction(projectId: string) {
  return act(async () => repo.publishProject(await requireUser({ publish: true }), id(projectId)));
}
export async function unpublishProjectAction(projectId: string) {
  return act(async () => {
    await repo.unpublishProject(await requireUser({ publish: true }), id(projectId));
  });
}
export async function archiveProjectAction(projectId: string) {
  return act(async () => {
    await repo.archiveProject(await requireUser({ role: "admin" }), id(projectId));
  });
}
export async function unarchiveProjectAction(projectId: string) {
  return act(async () => {
    await repo.unarchiveProject(await requireUser({ role: "admin" }), id(projectId));
  });
}
export async function trashProjectAction(projectId: string) {
  return act(async () => {
    await repo.trashProject(await requireUser({ role: "admin" }), id(projectId));
  });
}
export async function untrashProjectAction(projectId: string) {
  return act(async () => {
    await repo.untrashProject(await requireUser({ role: "admin" }), id(projectId));
  });
}
export async function deleteProjectAction(projectId: string) {
  return act(async () => repo.deleteProject(await requireUser({ role: "admin" }), id(projectId)));
}
export async function duplicateProjectAction(projectId: string) {
  return act(async () => ({ id: (await repo.duplicateProject(await requireUser(), id(projectId)))._id }));
}
export async function discardProjectAction(projectId: string) {
  return act(async () => repo.discardDraft(await requireUser(), id(projectId)));
}
export async function reorderProjectsAction(ids: string[]) {
  return act(async () => repo.reorderProjects(await requireUser({ publish: true }), z.array(uuid).max(1000).parse(ids)));
}
export async function projectVersionsAction(projectId: string) {
  return act(async () => {
    await requireUser();
    const list = await listVersions("project", id(projectId));
    return { versions: list.map((v) => ({ id: v._id, rev: v.rev, at: v.at.toISOString(), by: v.byName })) };
  });
}
export async function restoreProjectVersionAction(projectId: string, versionId: string) {
  return act(async () => repo.restoreProjectVersion(await requireUser(), id(projectId), id(versionId)));
}
