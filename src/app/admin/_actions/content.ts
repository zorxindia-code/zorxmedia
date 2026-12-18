"use server";

import { z } from "zod";
import { act } from "@/lib/cms/act";
import { requireUser } from "@/lib/cms/auth";
import { listVersions } from "@/lib/cms/log";
import * as repo from "@/lib/cms/repo/content";
import * as users from "@/lib/cms/repo/users";
import { uuid } from "@/lib/cms/schemas";

const id = (v: unknown) => uuid.parse(v);
const ids = (v: unknown) => z.array(uuid).max(1000).parse(v);
const rev = (v: unknown) => z.number().int().parse(v);
const versions = async (entity: "bts" | "service" | "showreel", entityId: string) =>
  (await listVersions(entity, entityId)).map((v) => ({ id: v._id, rev: v.rev, at: v.at.toISOString(), by: v.byName }));

// behind the scenes
/** A new behind-the-scenes story. From a project, it reuses that project's files: nothing is uploaded twice. */
export async function createBtsAction(from?: { projectId: string; title: string; media: { id: string }[] }) {
  return act(async () => {
    const user = await requireUser();
    const init = from
      ? { projectId: id(from.projectId), title: z.string().trim().max(120).parse(from.title) || "Untitled", media: z.array(z.object({ id: uuid })).max(60).parse(from.media) }
      : undefined;
    return { id: (await repo.createBts(user, init))._id };
  });
}
export async function saveBtsAction(btsId: string, content: unknown, r: number) {
  return act(async () => {
    const doc = await repo.saveBts(await requireUser(), id(btsId), content, rev(r));
    return { rev: doc.rev, savedAt: doc.updatedAt.toISOString() };
  });
}
export async function publishBtsAction(btsId: string) {
  return act(async () => repo.publishBts(await requireUser({ publish: true }), id(btsId)));
}
export async function unpublishBtsAction(btsId: string) {
  return act(async () => repo.setBtsStatus(await requireUser({ publish: true }), id(btsId), "draft"));
}
export async function archiveBtsAction(btsId: string, trash = false) {
  return act(async () => repo.setBtsStatus(await requireUser({ role: "admin" }), id(btsId), "archived", trash));
}
export async function restoreBtsAction(btsId: string) {
  return act(async () => repo.setBtsStatus(await requireUser({ role: "admin" }), id(btsId), "draft", false));
}
export async function deleteBtsAction(btsId: string) {
  return act(async () => repo.deleteBts(await requireUser({ role: "admin" }), id(btsId)));
}
export async function reorderBtsAction(list: string[]) {
  return act(async () => repo.reorderBts(await requireUser({ publish: true }), ids(list)));
}
export async function btsVersionsAction(btsId: string) {
  return act(async () => {
    await requireUser();
    return { versions: await versions("bts", id(btsId)) };
  });
}
export async function restoreBtsVersionAction(btsId: string, versionId: string) {
  return act(async () => repo.restoreVersionToDraft(await requireUser(), "bts", id(btsId), id(versionId)));
}

// services
const serviceSlug = (s: unknown) => z.enum(["film", "photography", "aerial", "social"]).parse(s);
export async function saveServiceAction(slug: string, content: unknown, r: number) {
  return act(async () => {
    const doc = await repo.saveService(await requireUser(), serviceSlug(slug), content, rev(r));
    return { rev: doc.rev, savedAt: doc.updatedAt.toISOString() };
  });
}
export async function publishServiceAction(slug: string) {
  return act(async () => repo.publishService(await requireUser({ publish: true }), serviceSlug(slug)));
}
export async function resetServiceAction(slug: string) {
  return act(async () => repo.resetService(await requireUser({ role: "admin" }), serviceSlug(slug)));
}
export async function serviceVersionsAction(slug: string) {
  return act(async () => {
    await requireUser();
    return { versions: await versions("service", serviceSlug(slug)) };
  });
}
export async function restoreServiceVersionAction(slug: string, versionId: string) {
  return act(async () => repo.restoreVersionToDraft(await requireUser(), "service", serviceSlug(slug), id(versionId)));
}

// showreel
export async function saveShowreelAction(content: unknown, r: number) {
  return act(async () => {
    const doc = await repo.saveShowreel(await requireUser(), content, rev(r));
    return { rev: doc.rev, savedAt: doc.updatedAt.toISOString(), problems: await repo.checkShowreel(doc.draft) };
  });
}
export async function publishShowreelAction() {
  return act(async () => repo.publishShowreel(await requireUser({ publish: true })));
}
export async function restoreShowreelAction(versionId: string) {
  return act(async () => repo.restoreShowreel(await requireUser({ publish: true }), id(versionId)));
}
export async function resetShowreelAction() {
  return act(async () => repo.resetShowreel(await requireUser({ role: "admin" })));
}
export async function showreelVersionsAction() {
  return act(async () => {
    await requireUser();
    return { versions: await versions("showreel", "showreel") };
  });
}

// team: visible changes are live at once, so they need publish permission
export async function saveTeamAction(memberId: string | null, input: unknown) {
  return act(async () => ({ id: await repo.saveTeamMember(await requireUser({ publish: true }), memberId ? id(memberId) : null, input) }));
}
export async function deleteTeamAction(memberId: string) {
  return act(async () => repo.deleteTeamMember(await requireUser({ publish: true }), id(memberId)));
}
export async function reorderTeamAction(list: string[]) {
  return act(async () => repo.reorderTeam(await requireUser({ publish: true }), ids(list)));
}

// featured
export async function setFeaturedAction(list: string[]) {
  return act(async () => repo.setFeatured(await requireUser({ publish: true }), ids(list)));
}

// categories
export async function addCategoryAction(name: string) {
  return act(async () => repo.addCategory(await requireUser({ role: "admin" }), z.string().parse(name)));
}
export async function renameCategoryAction(catId: string, name: string) {
  return act(async () => repo.renameCategory(await requireUser({ role: "admin" }), id(catId), z.string().parse(name)));
}
export async function removeCategoryAction(catId: string) {
  return act(async () => repo.removeCategory(await requireUser({ role: "admin" }), id(catId)));
}

// people
export async function addUserAction(input: unknown, password: string) {
  return act(async () => users.addUser(await requireUser({ role: "admin" }), input, z.string().parse(password)));
}
export async function updateUserAction(userId: string, input: unknown, active: boolean) {
  return act(async () => users.updateUser(await requireUser({ role: "admin" }), id(userId), input, z.boolean().parse(active)));
}
export async function resetPasswordAction(userId: string, password: string) {
  return act(async () => users.resetPassword(await requireUser({ role: "admin" }), id(userId), z.string().parse(password)));
}
export async function changePasswordAction(current: string, next: string) {
  return act(async () => users.changeOwnPassword(await requireUser(), z.string().max(200).parse(current), z.string().parse(next)));
}
