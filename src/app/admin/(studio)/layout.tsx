import type { ReactNode } from "react";
import { Shell } from "@/components/studio/Sidebar";
import { requirePage } from "@/lib/cms/auth";
import { dbConfigured, storageConfigured } from "@/lib/cms/env";

export default async function StudioLayout({ children }: { children: ReactNode }) {
  if (!dbConfigured())
    return (
      <main id="page" className="zs-login">
        <div className="zs-login__box">
          <h1>Setup needed</h1>
          <p className="zs-note is-warn">MONGODB_URI is not set, so the Content Studio cannot start. Follow CONTENT_STUDIO_SETUP.md, then redeploy.</p>
        </div>
      </main>
    );
  const user = await requirePage();
  return (
    <Shell user={user}>
      {!storageConfigured() && (
        <p className="zs-note is-warn" style={{ marginBottom: "1.25rem" }}>
          File storage (Cloudflare R2) is not connected, so uploads and publishing media are switched off. See CONTENT_STUDIO_SETUP.md.
        </p>
      )}
      {children}
    </Shell>
  );
}
