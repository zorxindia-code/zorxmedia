import { TeamEditor } from "@/components/studio/TeamEditor";
import { requirePage } from "@/lib/cms/auth";
import { storageConfigured } from "@/lib/cms/env";
import { mediaItems } from "@/lib/cms/items";
import { listTeam } from "@/lib/cms/repo/content";

export const metadata = { title: "Team" };

export default async function Team() {
  const me = await requirePage();
  const docs = await listTeam();
  const members = docs.map((d) => ({ id: d._id, name: d.name, role: d.role, bio: d.bio, photo: d.photo, visible: d.visible, links: d.links }));
  const media = storageConfigured() ? await mediaItems(members.flatMap((m) => (m.photo ? [m.photo.id] : []))) : [];
  return <TeamEditor members={members} media={media} canEdit={me.canPublish} />;
}
