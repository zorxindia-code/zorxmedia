import { Settings } from "@/components/studio/Settings";
import { requirePage } from "@/lib/cms/auth";
import { collections } from "@/lib/cms/db";
import { env, storageConfigured } from "@/lib/cms/env";
import { listCategories } from "@/lib/cms/repo/content";
import { listUsers } from "@/lib/cms/repo/users";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const me = await requirePage();
  const isAdmin = me.role === "admin";
  const [people, categories, projects] = isAdmin ? await Promise.all([listUsers(), listCategories(), (await collections.projects()).find({ deletedAt: null }, { projection: { "draft.categories": 1, "published.categories": 1 } }).toArray()]) : [[], [], []];
  const used = (name: string) => projects.filter((p) => p.draft.categories.includes(name) || p.published?.categories.includes(name)).length;
  return (
    <Settings
      me={{ id: me._id, role: me.role }}
      people={people.map((p) => ({ id: p._id, name: p.name, email: p.email, role: p.role, canPublish: p.canPublish, active: p.active, lastLoginAt: p.lastLoginAt?.toISOString() ?? null }))}
      categories={categories.map((c) => ({ id: c._id, name: c.name, used: used(c.name) }))}
      status={[
        { label: "Database", ok: true, detail: `MongoDB, database “${env.mongoDb}”` },
        { label: "File storage", ok: storageConfigured(), detail: storageConfigured() ? `Cloudflare R2, public files at ${env.r2.publicUrl}` : "Uploads are off until the R2 settings are added." },
        { label: "Cookies", ok: env.secureCookies || process.env.NODE_ENV !== "production", detail: env.secureCookies ? "Secure (HTTPS only)" : "Local development mode" },
      ]}
    />
  );
}
