/**
 * All site content. Copy, services and projects are TEMPORARY.
 * Media lives in public/media/<folder>: 01.webp, 01-tall.webp ..., loop.mp4, loop-phone.mp4.
 * Replace a file with the same name, or change the folder here.
 */
export const still = (folder: string, n = 1, tall = false) => `/media/${folder}/${String(n).padStart(2, "0")}${tall ? "-tall" : ""}.webp`;
export const loop = (folder: string) => ({ desktop: `/media/${folder}/loop.mp4`, phone: `/media/${folder}/loop-phone.mp4` });

/** The address search engines and shared links use. */
export const SITE = "https://www.zorxmedia.com";

/** The only place contact details are written. Set `email` and the email row, footer link and brief form switch on. */
export const contact = {
  email: null as string | null,
  phone: { label: "+971 54 396 2660", href: "tel:+971543962660" },
  office: {
    name: "UAE office",
    lines: ["Office No. 147, Emarat Atrium,", "Sheikh Zayed Road (E11),", "Dubai, United Arab Emirates"],
    map: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Emarat Atrium, Sheikh Zayed Road, Dubai, United Arab Emirates")}`,
  },
  instagram: { handle: "@zorx.media", href: "https://www.instagram.com/zorx.media/" },
  parent: { name: "ZORX Interactive Agency", href: "https://www.zorxinteractiveagency.com/" },
};

/** The same details for search engines. */
export const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE}/#organization`,
  name: "ZORX Media",
  url: SITE,
  logo: `${SITE}/LOGO/ZORX-media-logo.png`,
  telephone: contact.phone.href.slice(4),
  ...(contact.email && { email: contact.email }),
  address: { "@type": "PostalAddress", streetAddress: "Office No. 147, Emarat Atrium, Sheikh Zayed Road (E11)", addressLocality: "Dubai", addressCountry: "AE" },
  sameAs: [contact.instagram.href],
  parentOrganization: { "@type": "Organization", name: contact.parent.name, url: contact.parent.href },
};

export const reel = { src: "/media/site/reel/film.mp4", poster: still("site/reel"), title: "Sample reel", ratio: 1.6 };

/**
 * The studio's own reel, 9:16. film.mp4 is the whole original, same size, frames and sound, at a
 * bitrate that streams: the 15.7 Mbps master in public/videos stalls on ordinary connections.
 * Everything here is made by scripts/make-showreel.sh; the master is never changed.
 */
export const showreel = { src: "/media/site/showreel-portrait/film.mp4", poster: still("site/showreel-portrait"), title: "ZORX Media showreel", ratio: 9 / 16 };

export type Service = {
  slug: string;
  name: string;
  line: string;
  /** Hero title. "[]" marks where the growing picture sits. */
  title: [string, string, string];
  statement: string;
  does: { name: string; text: string }[];
  set: { heading: string; kind: "stages" | "wall" | "flight" | "formats"; text: string };
  faq: { q: string; a: string }[];
};

const faq = [
  { q: "What do you need from us to start?", a: "A goal, a rough date and any limits you already know about. A finished brief helps, but a conversation works too." },
  { q: "Can one shoot cover several outputs?", a: "Yes. List every place the work will appear before the shoot, so each format is framed on the day and not cropped later." },
  { q: "Who looks after the files afterwards?", a: "Delivery formats, storage and usage are agreed in writing before production begins." },
];

export const services: Service[] = [
  {
    slug: "film",
    name: "Video",
    line: "Brand films, launches and documentary",
    title: ["We roll", "until it []", "feels true"],
    statement: "Film is how people meet you before they meet you. We plan it tightly, then leave room for the moment nobody planned.",
    does: [
      { name: "Brand films", text: "One idea, told well enough to be remembered." },
      { name: "Launch films", text: "The first look at something new." },
      { name: "Documentary", text: "Real people, given time to speak." },
      { name: "Event films", text: "The energy of the room, cut to keep it." },
      { name: "Post-production", text: "Edit, colour and sound under one roof." },
    ],
    set: { kind: "stages", heading: "Script to screen", text: "Five stages, with a clear decision at the end of each." },
    faq,
  },
  {
    slug: "photography",
    name: "Photography",
    line: "Campaign, portrait and product stills",
    title: ["Hold still", "for [] that", "one frame"],
    statement: "A good photograph earns a second look. We light it, frame it and wait for it.",
    does: [
      { name: "Campaign", text: "A set of images that belong together." },
      { name: "Portrait", text: "People who look like themselves, on a good day." },
      { name: "Product", text: "Surface, weight and scale you can almost feel." },
      { name: "Live events", text: "Front of stage, backstage and the crowd between." },
      { name: "Places", text: "Buildings and interiors at their best hour." },
    ],
    set: { kind: "wall", heading: "Every frame counts", text: "A shoot should leave you with a library, not one hero image." },
    faq,
  },
  {
    slug: "aerial",
    name: "Drone",
    line: "Drone film and stills from above",
    title: ["Look up", "then [] look", "back down"],
    statement: "Height changes the story. A road becomes a line, a crowd becomes a pattern, a coast becomes a map.",
    does: [
      { name: "Landscapes", text: "Scale that a ground camera cannot show." },
      { name: "Property", text: "A site, its setting and how to reach it." },
      { name: "Events", text: "The whole crowd in one move." },
      { name: "Progress", text: "The same view, repeated as a project grows." },
      { name: "Film support", text: "Aerial units for larger productions." },
    ],
    set: { kind: "flight", heading: "Planned on the ground", text: "Route, light, weather and permissions are settled before take-off." },
    faq,
  },
  {
    slug: "social",
    name: "Social Media",
    line: "Short films made for the feed",
    title: ["Stop the", "[] scroll", "with a story"],
    statement: "The first second decides the rest. We build for the thumb, the mute button and the small screen.",
    does: [
      { name: "Reels and shorts", text: "Vertical from the first frame." },
      { name: "Cutdowns", text: "Every length you need from one master." },
      { name: "Series", text: "A format people come back for." },
      { name: "Live coverage", text: "Shot, cut and posted while it still matters." },
      { name: "Loops", text: "Small moving pictures for sites and screens." },
    ],
    set: { kind: "formats", heading: "One shoot, every shape", text: "The frame changes. The picture still works." },
    faq,
  },
];

/** Sample projects show the layout. They are labelled as samples everywhere. */
export type Project = { slug: string; title: string; services: string[]; text: string };
export const projects: Project[] = [
  { slug: "street-motion", title: "Street Motion", services: ["film", "social"], text: "A study in speed, balance and bright walls." },
  { slug: "open-water", title: "Open Water", services: ["aerial", "film"], text: "Coastline and surf, seen from directly above." },
  { slug: "neon-night", title: "Neon Night", services: ["photography", "social"], text: "A city after dark, lit by its own signs." },
  { slug: "blue-hour", title: "Blue Hour", services: ["film", "photography"], text: "Live music from the wings, under violet light." },
  { slug: "red-dunes", title: "Red Dunes", services: ["aerial"], text: "Sand, shadow and very small people." },
  { slug: "low-rider", title: "Low Rider", services: ["film"], text: "Chrome, steel and engines in full sun." },
  { slug: "last-light", title: "Last Light", services: ["film", "photography"], text: "Dancers on the water as the sun goes." },
  { slug: "glass-city", title: "Glass City", services: ["aerial", "photography"], text: "Towers, reflections and hard geometry." },
  { slug: "amber-stage", title: "Amber Stage", services: ["photography", "social"], text: "A festival crowd at the peak of the set." },
];
export const serviceNames = (p: Project) => p.services.map((s) => services.find((x) => x.slug === s)!.name).join(", ");

const sticker = (name: string, w: number, h: number) => ({ name, src: `/media/stickers/${name}.webp`, w, h });
export const stickers = [
  sticker("skater", 326, 329),
  sticker("camera", 458, 349),
  sticker("lowrider", 458, 310),
  sticker("drone", 458, 314),
  { ...sticker("cameraman", 430, 580), src: "/media/stickers/cameraman-small.webp" },
  sticker("ball", 399, 390),
  sticker("stunt", 447, 284),
  sticker("guitar", 230, 458),
  sticker("rangefinder", 356, 292),
  sticker("player", 458, 413),
];
/** Our own cameraman at full size. The list above, which the hero trail preloads, has a light copy. */
export const cameraman = sticker("cameraman", 860, 1160);
export type StickerName = "cameraman" | "skater" | "camera" | "lowrider" | "drone" | "ball" | "stunt" | "guitar" | "rangefinder" | "player";

/** Name shown on the curtain while moving between pages. */
export function pageName(pathname: string) {
  const [, section, slug] = pathname.split("/");
  if (section === "services") return services.find((s) => s.slug === slug)?.name ?? "Services";
  if (section === "work" && slug) return `Project ${String(projects.findIndex((p) => p.slug === slug) + 1).padStart(2, "0")}`;
  return section ? section.charAt(0).toUpperCase() + section.slice(1) : "Home";
}
