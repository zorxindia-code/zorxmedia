import { z } from "zod";
import { BLOCKS, SERVICES } from "./model";

/** Plain text only: trims, strips control characters and caps the length. Content is rendered as text, never HTML. */
const text = (max: number) =>
  z
    .string()
    .max(max * 2)
    .transform((s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max));

const uuid = z.string().uuid();
const ref = z.object({ id: uuid, alt: text(300).optional(), caption: text(300).optional() });
const refOrNull = ref.nullable();
export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens.")
  .min(2)
  .max(80);

const block = z
  .object({ id: uuid, type: z.enum(Object.keys(BLOCKS) as [keyof typeof BLOCKS, ...(keyof typeof BLOCKS)[]]), items: z.array(refOrNull).max(3) })
  .refine((b) => b.items.length === BLOCKS[b.type].slots.length, "A gallery block has the wrong number of items.");

export const projectContentSchema = z.object({
  title: text(120).pipe(z.string().min(1, "Add a title.")),
  slug: slugSchema,
  client: text(120),
  year: text(10),
  location: text(120),
  summary: text(600),
  requirements: text(4000),
  approach: text(4000),
  deliverables: text(4000),
  categories: z.array(text(60)).max(12),
  services: z.array(z.enum(SERVICES.map((s) => s.slug) as [string, ...string[]])).max(4) as z.ZodType<("film" | "photography" | "aerial" | "social")[]>,
  cover: refOrNull,
  mobileCover: refOrNull,
  mainVideo: refOrNull,
  highlight: refOrNull,
  reels: z.array(ref).max(20),
  videos: z.array(ref).max(20),
  bts: z.array(ref).max(60),
  blocks: z.array(block).max(60),
  seo: z.object({ title: text(70), description: text(200), image: refOrNull, noindex: z.boolean() }),
  clientApproved: z.boolean(),
  rightsConfirmed: z.boolean(),
});

export const btsContentSchema = z.object({
  title: text(120).pipe(z.string().min(1, "Add a title.")),
  description: text(1200),
  category: text(60),
  cover: refOrNull,
  media: z.array(ref).max(60),
  projectId: uuid.nullable(),
});

export const serviceContentSchema = z.object({
  cover: refOrNull,
  description: text(600),
  gallery: z.array(ref).max(12),
  promo: refOrNull,
  related: z.array(uuid).max(6),
});

export const showreelContentSchema = z.object({ wide: refOrNull, tall: refOrNull, film: refOrNull });

export const teamSchema = z.object({
  name: text(80).pipe(z.string().min(1, "Add a name.")),
  role: text(80),
  bio: text(600),
  photo: z.object({ id: uuid, alt: text(300).optional() }).nullable(),
  visible: z.boolean(),
  links: z
    .array(z.object({ label: text(40), url: z.string().trim().url("Links must be full web addresses.").max(300).refine((u) => /^https?:\/\//.test(u), "Links must start with https://") }))
    .max(5),
});

export const uploadSchema = z.object({
  filename: z.string().min(1).max(300),
  mime: z.string().max(60),
  size: z.number().int().positive(),
  kind: z.enum(["image", "video"]),
  width: z.number().int().positive().max(20000),
  height: z.number().int().positive().max(20000),
  duration: z.number().positive().max(6 * 3600).nullable(),
  webReady: z.boolean(),
  faststart: z.boolean().nullable(),
  folder: text(80).nullable(),
  derived: z.array(z.object({ name: z.string().max(40), width: z.number().int().positive(), height: z.number().int().positive(), size: z.number().int().positive() })).max(8),
});

export const userSchema = z.object({
  name: text(80).pipe(z.string().min(1)),
  email: z.string().trim().toLowerCase().email().max(200),
  role: z.enum(["admin", "editor"]),
  canPublish: z.boolean(),
});

export { uuid };
