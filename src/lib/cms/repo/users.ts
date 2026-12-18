import "server-only";
import { randomUUID } from "node:crypto";
import { endSessionsOf, type SessionUser } from "../auth";
import { collections } from "../db";
import { created, logActivity, stamp } from "../log";
import { hashPassword, passwordProblem, verifyPassword } from "../password";
import { userSchema } from "../schemas";
import { ContentError } from "./projects";

export const listUsers = async () => (await collections.users()).find({}, { projection: { passwordHash: 0 } }).sort({ createdAt: 1 }).toArray();

/** Administrators add people; there is no public sign-up. */
export async function addUser(user: SessionUser, input: unknown, password: string) {
  const parsed = userSchema.safeParse(input);
  if (!parsed.success) throw new ContentError(parsed.error.issues[0]?.message ?? "Check the details.");
  const problem = passwordProblem(password);
  if (problem) throw new ContentError(problem);
  const users = await collections.users();
  if (await users.findOne({ email: parsed.data.email })) throw new ContentError("Someone with that email already has access.");
  await users.insertOne({ _id: randomUUID(), ...parsed.data, passwordHash: await hashPassword(password), active: true, lastLoginAt: null, ...created(user) });
  await logActivity(user, "gave access to", "user", parsed.data.email, parsed.data.name);
}

export async function updateUser(user: SessionUser, id: string, input: unknown, active: boolean) {
  const parsed = userSchema.safeParse(input);
  if (!parsed.success) throw new ContentError(parsed.error.issues[0]?.message ?? "Check the details.");
  const users = await collections.users();
  if (id === user._id && (!active || parsed.data.role !== "admin")) throw new ContentError("You cannot remove your own administrator access.");
  if (parsed.data.role !== "admin" || !active) {
    const admins = await users.countDocuments({ role: "admin", active: true, _id: { $ne: id } });
    if (!admins) throw new ContentError("There must always be at least one active administrator.");
  }
  await users.updateOne({ _id: id }, { $set: { ...parsed.data, active, ...stamp(user) } });
  if (!active) await endSessionsOf(id);
  await logActivity(user, active ? "updated access for" : "removed access for", "user", id, parsed.data.name);
}

export async function resetPassword(user: SessionUser, id: string, password: string) {
  const problem = passwordProblem(password);
  if (problem) throw new ContentError(problem);
  await (await collections.users()).updateOne({ _id: id }, { $set: { passwordHash: await hashPassword(password), ...stamp(user) } });
  await endSessionsOf(id, id === user._id);
  await logActivity(user, "reset the password of", "user", id, id);
}

export async function changeOwnPassword(user: SessionUser, current: string, next: string) {
  const users = await collections.users();
  const me = await users.findOne({ _id: user._id });
  if (!me || !(await verifyPassword(current, me.passwordHash))) throw new ContentError("Your current password is not right.");
  const problem = passwordProblem(next);
  if (problem) throw new ContentError(problem);
  await users.updateOne({ _id: user._id }, { $set: { passwordHash: await hashPassword(next), ...stamp(user) } });
  await endSessionsOf(user._id, true);
  await logActivity(user, "changed their password", "user", user._id, user.name);
}
