/**
 * Content Studio maintenance, run from a terminal:
 *
 *   npm run studio -- migrate                   set up the database (safe to run again)
 *   npm run studio -- create-admin --email you@example.com --name "Your Name"
 *   npm run studio -- cors https://www.zorxmedia.com http://localhost:3000
 *   npm run studio -- cleanup                   remove abandoned uploads
 *
 * Settings come from .env.local (or the environment). Nothing here prints secrets.
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { createInterface } from "node:readline/promises";

for (const f of [".env.local", ".env"]) if (existsSync(f)) process.loadEnvFile(f);

const [cmd, ...args] = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

/** The same sample always gets the same id, so a second run finds what the first made. */
const sampleId = (slug: string) => {
  const h = createHash("sha256").update(`zorx-sample:${slug}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16]!, 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

async function migrate() {
  const { collections } = await import("../src/lib/cms/db");
  const { listCategories } = await import("../src/lib/cms/repo/content");
  const { emptyProject } = await import("../src/lib/cms/model");
  const { projects: samples } = await import("../src/lib/content/site");

  // Connecting creates every index.
  const projects = await collections.projects();
  console.log("Indexes: ready");

  const cats = await listCategories();
  console.log(`Categories: ${cats.length}`);

  await (await collections.settings()).updateOne({ _id: "site" }, { $setOnInsert: { featured: [], updatedAt: new Date(), updatedBy: null } }, { upsert: true });

  // The built-in sample projects come in as clearly marked placeholders: published so the
  // Work page looks the same, never indexed, and free to edit, replace or archive. Nothing
  // already in the studio is overwritten, and no client details are invented.
  let added = 0;
  for (const [i, s] of samples.entries()) {
    const _id = sampleId(s.slug);
    if (await projects.findOne({ $or: [{ _id }, { slug: s.slug }, { publishedSlug: s.slug }] }, { projection: { _id: 1 } })) continue;
    const content = { ...emptyProject(s.title, s.slug), year: "", summary: s.text, services: s.services as never, seo: { ...emptyProject().seo, noindex: true } };
    const now = new Date();
    await projects.insertOne({
      _id,
      slug: s.slug,
      publishedSlug: s.slug,
      status: "published",
      placeholder: true,
      sample: s.slug,
      order: i + 1,
      draft: content,
      published: content,
      rev: 1,
      publishedRev: 1,
      publishedAt: now,
      publishedBy: null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
      createdBy: null,
      updatedBy: null,
    });
    added++;
  }
  console.log(`Sample projects: ${added} imported, ${samples.length - added} already there`);

  const admins = await (await collections.users()).countDocuments({ role: "admin", active: true });
  if (!admins) console.log("\nNo administrator yet. Next: npm run studio -- create-admin --email you@example.com --name \"Your Name\"");
}

async function ask(question: string, hidden = false) {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  if (hidden) {
    const out = rl as unknown as { _writeToOutput: (s: string) => void; output: NodeJS.WriteStream };
    out._writeToOutput = (s: string) => out.output.write(s.includes(question) ? s : "");
  }
  const answer = await rl.question(question);
  rl.close();
  if (hidden) process.stdout.write("\n");
  return answer;
}

async function createAdmin() {
  const { collections } = await import("../src/lib/cms/db");
  const { hashPassword, passwordProblem } = await import("../src/lib/cms/password");
  const { userSchema } = await import("../src/lib/cms/schemas");
  const { randomUUID } = await import("node:crypto");

  const email = flag("email") ?? (await ask("Email: "));
  const name = flag("name") ?? (await ask("Name: "));
  const input = userSchema.safeParse({ email, name, role: "admin", canPublish: true });
  if (!input.success) throw new Error(input.error.issues[0]?.message ?? "Check the email and name.");

  // Never on the command line, where it would land in shell history.
  const password = process.env.STUDIO_ADMIN_PASSWORD ?? (await ask("Password (at least 12 characters): ", true));
  const problem = passwordProblem(password);
  if (problem) throw new Error(problem);

  const users = await collections.users();
  const now = new Date();
  const existing = await users.findOne({ email: input.data.email });
  if (existing) {
    await users.updateOne({ _id: existing._id }, { $set: { role: "admin", canPublish: true, active: true, passwordHash: await hashPassword(password), updatedAt: now } });
    console.log(`${input.data.email} is now an active administrator with the new password.`);
  } else {
    await users.insertOne({ _id: randomUUID(), ...input.data, passwordHash: await hashPassword(password), active: true, lastLoginAt: null, createdAt: now, updatedAt: now, createdBy: null, updatedBy: null });
    console.log(`Administrator ${input.data.email} created. Sign in at /admin.`);
  }
}

async function cors() {
  const { configureCors } = await import("../src/lib/cms/storage");
  const origins = args.length ? args : ["https://www.zorxmedia.com", "https://zorxmedia.com", "http://localhost:3000"];
  for (const o of origins) if (!/^https?:\/\/[^/]+$/.test(o)) throw new Error(`Not an origin: ${o} (use https://host, no path)`);
  await configureCors(origins);
  console.log(`Uploads allowed from: ${origins.join(", ")}`);
}

async function cleanup() {
  const { cleanAbandoned, prunePublic } = await import("../src/lib/cms/media");
  console.log(`Abandoned uploads removed: ${await cleanAbandoned()}`);
  console.log(`Files taken out of public view: ${await prunePublic()}`);
}

const commands: Record<string, () => Promise<void>> = { migrate, "create-admin": createAdmin, cors, cleanup };
const run = cmd ? commands[cmd] : undefined;
if (!run) {
  console.log(`Commands: ${Object.keys(commands).join(", ")}`);
  process.exit(cmd ? 1 : 0);
}
run()
  .then(() => process.exit(0))
  .catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
