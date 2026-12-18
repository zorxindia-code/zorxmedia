/**
 * Content shapes shared by the studio's server and browser code. No secrets and
 * no server imports here: the editors import these types and constants.
 */

export const SERVICES = [
  { slug: "film", name: "Video" },
  { slug: "photography", name: "Photography" },
  { slug: "aerial", name: "Drone" },
  { slug: "social", name: "Social Media" },
] as const;
export type ServiceSlug = (typeof SERVICES)[number]["slug"];
export const serviceName = (slug: string) => SERVICES.find((s) => s.slug === slug)?.name ?? slug;

export const DEFAULT_CATEGORIES = [
  "Corporate & Brand Films",
  "Real Estate & Property",
  "Events & Concerts",
  "Food & Hospitality",
  "Fashion & Lifestyle",
  "Portraits",
  "Products & E-commerce",
  "Automotive",
  "Drone & Aerial",
  "Social Media Campaigns",
  "Other",
];

export type Role = "admin" | "editor";
export type MediaKind = "image" | "video";
export type Status = "draft" | "published" | "archived";

/** A use of a library file. Alt text and caption may differ per use; empty means "use the file's own". */
export type MediaRef = { id: string; alt?: string; caption?: string };

export const BLOCKS = {
  landscape: { label: "Full-width landscape image", slots: ["image"] },
  portrait: { label: "Single portrait image", slots: ["image"] },
  two: { label: "Two images side by side", slots: ["image", "image"] },
  three: { label: "Three images in a row", slots: ["image", "image", "image"] },
  video: { label: "Landscape video", slots: ["video"] },
  reel: { label: "Vertical reel (9:16)", slots: ["video"] },
  mixed: { label: "Photo and video side by side", slots: ["any", "any"] },
} as const satisfies Record<string, { label: string; slots: readonly ("image" | "video" | "any")[] }>;
export type BlockType = keyof typeof BLOCKS;
export type GalleryBlock = { id: string; type: BlockType; items: (MediaRef | null)[] };

export type Seo = { title: string; description: string; image: MediaRef | null; noindex: boolean };

export type ProjectContent = {
  title: string;
  slug: string;
  client: string;
  year: string;
  location: string;
  summary: string;
  requirements: string;
  approach: string;
  deliverables: string;
  categories: string[];
  services: ServiceSlug[];
  cover: MediaRef | null;
  mobileCover: MediaRef | null;
  mainVideo: MediaRef | null;
  highlight: MediaRef | null;
  reels: MediaRef[];
  videos: MediaRef[];
  bts: MediaRef[];
  blocks: GalleryBlock[];
  seo: Seo;
  clientApproved: boolean;
  rightsConfirmed: boolean;
};

export const emptySeo = (): Seo => ({ title: "", description: "", image: null, noindex: false });
export const emptyProject = (title = "Untitled project", slug = ""): ProjectContent => ({
  title,
  slug,
  client: "",
  year: String(new Date().getFullYear()),
  location: "",
  summary: "",
  requirements: "",
  approach: "",
  deliverables: "",
  categories: [],
  services: [],
  cover: null,
  mobileCover: null,
  mainVideo: null,
  highlight: null,
  reels: [],
  videos: [],
  bts: [],
  blocks: [],
  seo: emptySeo(),
  clientApproved: false,
  rightsConfirmed: false,
});

export type BtsContent = {
  title: string;
  description: string;
  category: string;
  cover: MediaRef | null;
  media: MediaRef[];
  projectId: string | null;
};
export const emptyBts = (): BtsContent => ({ title: "Untitled", description: "", category: "", cover: null, media: [], projectId: null });

export type ServiceContent = {
  cover: MediaRef | null;
  description: string;
  gallery: MediaRef[];
  promo: MediaRef | null;
  related: string[];
};
export const emptyService = (): ServiceContent => ({ cover: null, description: "", gallery: [], promo: null, related: [] });

/**
 * The hero's landscape video is one composite whose middle third is the reel, so it
 * must keep the original 1644:960 frame. The portrait reel is 9:16.
 */
export const REEL_RATIOS = { wide: 1644 / 960, tall: 9 / 16 } as const;
export type ShowreelContent = { wide: MediaRef | null; tall: MediaRef | null; film: MediaRef | null };
export const emptyShowreel = (): ShowreelContent => ({ wide: null, tall: null, film: null });

export const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const VIDEO_TYPES = ["video/mp4", "video/quicktime"] as const;
export const LIMITS = {
  image: 60 * 1024 * 1024,
  /** R2 copies objects up to 5 GB in one request; larger files would need a multipart copy on publish. */
  video: 5 * 1000 * 1000 * 1000,
  multipartFrom: 64 * 1024 * 1024,
  partSize: 16 * 1024 * 1024,
};
/** Widths generated in the browser for every uploaded image. */
export const IMAGE_WIDTHS = [480, 960, 1600, 2400] as const;
