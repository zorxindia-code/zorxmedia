import type { BtsContent, MediaKind, ProjectContent, Role, ServiceContent, ShowreelContent, Status } from "./model";

export type Stamp = { createdAt: Date; updatedAt: Date; createdBy: string | null; updatedBy: string | null };

export type UserDoc = Stamp & {
  _id: string;
  email: string;
  name: string;
  role: Role;
  /** Editors publish only when an administrator allows it. Administrators always can. */
  canPublish: boolean;
  passwordHash: string;
  active: boolean;
  lastLoginAt: Date | null;
};

export type SessionDoc = { _id: string; userId: string; createdAt: Date; expiresAt: Date; absoluteExpiresAt: Date; ua: string };
export type RateLimitDoc = { _id: string; count: number; resetAt: Date };

export type StoredFile = { key: string; width: number; height: number; size: number };
export type MediaDoc = Stamp & {
  _id: string;
  kind: MediaKind;
  status: "uploading" | "ready" | "failed";
  filename: string;
  mime: string;
  size: number;
  width: number;
  height: number;
  duration: number | null;
  alt: string;
  caption: string;
  folder: string | null;
  original: { key: string; mime: string; size: number };
  /** Images: WebP widths, ascending. Videos: none, the original is the playback file. */
  variants: StoredFile[];
  thumb: StoredFile | null;
  poster: StoredFile | null;
  /** Videos: the editor's browser decoded it and it is an MP4, so every browser can play it. */
  webReady: boolean;
  faststart: boolean | null;
  upload: { multipartId: string | null; partSize: number | null } | null;
  /** Keys currently copied to the public bucket. */
  publicKeys: string[];
  deletedAt: Date | null;
};

type Publishable<C> = Stamp & {
  draft: C;
  published: C | null;
  rev: number;
  publishedRev: number | null;
  publishedAt: Date | null;
  publishedBy: string | null;
};

export type ProjectDoc = Publishable<ProjectContent> & {
  _id: string;
  slug: string;
  publishedSlug: string | null;
  status: Status;
  placeholder: boolean;
  /** Slug of the built-in sample this was imported from; its bundled pictures show until real media is added. */
  sample?: string | null;
  order: number;
  deletedAt: Date | null;
};
export type BtsDoc = Publishable<BtsContent> & { _id: string; status: Status; order: number; deletedAt: Date | null };
export type ServiceDoc = Publishable<ServiceContent> & { _id: string };
export type ShowreelDoc = Publishable<ShowreelContent> & { _id: "showreel" };

export type TeamDoc = Stamp & {
  _id: string;
  order: number;
  visible: boolean;
  name: string;
  role: string;
  photo: { id: string; alt?: string } | null;
  bio: string;
  links: { label: string; url: string }[];
};

export type CategoryDoc = { _id: string; slug: string; name: string; order: number };
export type SettingsDoc = { _id: "site"; featured: string[]; updatedAt: Date; updatedBy: string | null };
export type Entity = "project" | "bts" | "service" | "showreel" | "team" | "media" | "user" | "category" | "featured";
export type VersionDoc = { _id: string; entity: Entity; entityId: string; rev: number; content: unknown; at: Date; by: string | null; byName: string };
export type ActivityDoc = { _id: string; at: Date; userId: string | null; userName: string; action: string; entity: Entity; entityId: string; label: string };
export type RedirectDoc = { _id: string; projectId: string; at: Date };
