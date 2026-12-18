import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { collections } from "./db";
import { dbConfigured, env } from "./env";
import type { Role } from "./model";
import type { UserDoc } from "./types";

export const COOKIE = "zx_studio";
/** Idle timeout: a session not used for this long ends. */
const IDLE_MS = 12 * 60 * 60 * 1000;
/** Absolute limit: sign in again at least this often. */
const ABSOLUTE_MS = 7 * 24 * 60 * 60 * 1000;

export type SessionUser = Pick<UserDoc, "_id" | "email" | "name" | "role" | "canPublish">;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  const ua = ((await headers()).get("user-agent") ?? "").slice(0, 200);
  await (await collections.sessions()).insertOne({
    _id: hashToken(token),
    userId,
    createdAt: new Date(now),
    expiresAt: new Date(now + IDLE_MS),
    absoluteExpiresAt: new Date(now + ABSOLUTE_MS),
    ua,
  });
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: env.secureCookies, sameSite: "lax", path: "/", maxAge: ABSOLUTE_MS / 1000 });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token && dbConfigured()) await (await collections.sessions()).deleteOne({ _id: hashToken(token) });
  jar.delete(COOKIE);
}

/** Ends every session of a user, e.g. after a password change or deactivation. */
export async function endSessionsOf(userId: string, keepCurrent = false) {
  const current = keepCurrent ? (await cookies()).get(COOKIE)?.value : undefined;
  await (await collections.sessions()).deleteMany({ userId, ...(current && { _id: { $ne: hashToken(current) } }) });
}

/** The signed-in user, or null. Checked against the database on every request. */
export const currentUser = cache(async (): Promise<SessionUser | null> => {
  if (!dbConfigured()) return null;
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const sessions = await collections.sessions();
  const session = await sessions.findOne({ _id: hashToken(token) });
  const now = Date.now();
  if (!session || session.expiresAt.getTime() < now || session.absoluteExpiresAt.getTime() < now) return null;
  const user = await (await collections.users()).findOne({ _id: session.userId, active: true }, { projection: { passwordHash: 0 } });
  if (!user) return null;
  // Slide the idle window, at most once a minute.
  if (session.expiresAt.getTime() - now < IDLE_MS - 60_000)
    await sessions.updateOne({ _id: session._id }, { $set: { expiresAt: new Date(Math.min(now + IDLE_MS, session.absoluteExpiresAt.getTime())) } });
  return { _id: user._id, email: user.email, name: user.name, role: user.role, canPublish: user.role === "admin" || user.canPublish };
});

export class AuthError extends Error {
  constructor(message = "You do not have permission to do that.") {
    super(message);
    this.name = "AuthError";
  }
}

type Need = { role?: Role; publish?: boolean };
const allowed = (u: SessionUser, need: Need) => (need.role !== "admin" || u.role === "admin") && (!need.publish || u.canPublish);

/** For pages: sends visitors to the login page, and the wrong role to the overview. */
export async function requirePage(need: Need = {}) {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  if (!allowed(user, need)) redirect("/admin?denied=1");
  return user;
}

/** For server actions and route handlers: throws, never redirects. */
export async function requireUser(need: Need = {}) {
  const user = await currentUser();
  if (!user) throw new AuthError("Your session has ended. Sign in again.");
  if (!allowed(user, need)) throw new AuthError();
  return user;
}
