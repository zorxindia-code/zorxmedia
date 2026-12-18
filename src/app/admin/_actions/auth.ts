"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSession, currentUser, destroySession } from "@/lib/cms/auth";
import { collections } from "@/lib/cms/db";
import { dbConfigured } from "@/lib/cms/env";
import { logActivity } from "@/lib/cms/log";
import { DUMMY_HASH, verifyPassword } from "@/lib/cms/password";
import { clear, hit } from "@/lib/cms/ratelimit";

export type LoginState = { error: string | null; email: string };

const WINDOW = 15 * 60 * 1000;

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(form.get("password") ?? "").slice(0, 200);
  const next = String(form.get("next") ?? "");
  if (!dbConfigured()) return { error: "The Content Studio database is not set up yet. See CONTENT_STUDIO_SETUP.md.", email };
  if (!email || !password) return { error: "Enter your email and password.", email };

  const ip = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "unknown";
  const [byIp, byEmail] = await Promise.all([hit(`login:ip:${ip}`, 30, WINDOW), hit(`login:email:${email}`, 6, WINDOW)]);
  if (!byIp || !byEmail) return { error: "Too many attempts. Wait 15 minutes and try again.", email };

  const users = await collections.users();
  const user = await users.findOne({ email });
  // Same work whether or not the email exists, so timing does not reveal who has access.
  const good = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !good || !user.active) return { error: "That email and password do not match an active account.", email };

  await clear(`login:email:${email}`);
  await createSession(user._id);
  await users.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
  await logActivity({ _id: user._id, name: user.name, email: user.email, role: user.role, canPublish: user.canPublish }, "signed in", "user", user._id, user.name);
  redirect(/^\/(admin|preview)(\/|$)/.test(next) && !next.startsWith("//") ? next : "/admin");
}

export async function logout() {
  const user = await currentUser();
  await destroySession();
  if (user) await logActivity(user, "signed out", "user", user._id, user.name);
  redirect("/admin/login");
}
