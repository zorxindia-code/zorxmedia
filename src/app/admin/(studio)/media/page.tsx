import { MediaLibrary } from "@/components/studio/MediaLibrary";
import { requirePage } from "@/lib/cms/auth";
import { storageConfigured } from "@/lib/cms/env";

export const metadata = { title: "Media library" };

export default async function Media() {
  const me = await requirePage();
  if (!storageConfigured())
    return (
      <>
        <div className="zs-head">
          <h1>Media library</h1>
        </div>
        <div className="zs-note is-warn">File storage is not connected yet, so nothing can be uploaded. An administrator needs to add the Cloudflare R2 settings described in CONTENT_STUDIO_SETUP.md.</div>
      </>
    );
  return <MediaLibrary isAdmin={me.role === "admin"} />;
}
