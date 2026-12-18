/**
 * What public components receive: plain URLs and numbers, already resolved.
 * Safe to import anywhere; no server code.
 */
export type Pic = { src: string; srcSet: string; width: number; height: number; alt: string; caption: string };
export type Clip = { src: string; poster: Pic | null; width: number; height: number; duration: number | null; alt: string; caption: string };
export type Shown = { id: string; kind: "image"; pic: Pic } | { id: string; kind: "video"; clip: Clip };

export type BlockView = { id: string; type: "landscape" | "portrait" | "two" | "three" | "video" | "reel" | "mixed"; items: Shown[] };

/** Extra fields a CMS project carries. Every one is optional, so the hard-coded samples still fit. */
export type ProjectExtras = {
  id?: string;
  placeholder?: boolean;
  client?: string;
  year?: string;
  location?: string;
  categories?: string[];
  requirements?: string;
  approach?: string;
  deliverables?: string;
  coverPic?: Pic;
  mobileCoverPic?: Pic;
  mainVideo?: Clip;
  highlight?: Clip;
  blocks?: BlockView[];
  reels?: Clip[];
  extraVideos?: Clip[];
  bts?: Shown[];
  seo?: { title: string; description: string; image: string | null; noindex: boolean };
  publishedAt?: string | null;
  updatedAt?: string | null;
};

export type ServiceView = { cover: Shown | null; description: string | null; gallery: Pic[]; promo: Clip | null; related: string[] };
export type ShowreelView = { wide: Clip | null; tall: Clip | null; film: Clip | null };
export type TeamView = { id: string; name: string; role: string; bio: string; photo: Pic | null; links: { label: string; url: string }[] };
export type BtsView = { id: string; title: string; description: string; category: string; cover: Shown | null; media: Shown[]; project: { slug: string; title: string } | null };

