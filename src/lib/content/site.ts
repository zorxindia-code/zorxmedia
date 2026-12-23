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
/**
 * What a real project adds to the list below. A project without it is a sample: kept out of
 * search results and the sitemap, and shown with the placeholder note instead of a case study.
 * Only write what the footage shows or the media team has confirmed. Leave a field out otherwise.
 */
export type ProjectDetail = {
  categories: string[];
  /** Only a name the footage itself confirms (signage, a logo card). Never inferred. */
  client?: string;
  /** Same rule: only a place named on screen. */
  location?: string;
  /** "Our approach" on the project page. */
  approach: string;
  /** "What we delivered": the finished film itself, not results or deal terms. */
  deliverables: string;
  /** The film at public/projects/<slug>/film.mp4, so the player opens at its real shape. */
  film: { width: number; height: number; duration: number };
  /** Without the brand: the root layout appends " | ZORX Media". Keep it under about 60 characters. */
  seoTitle: string;
  seoDescription: string;
};

export type Project = { slug: string; title: string; services: string[]; text: string; detail?: ProjectDetail };

/**
 * The one list of projects. The Work page, the homepage selection, every project page and the
 * sitemap read it through siteProjects(); the Content Studio replaces it once a database is
 * configured. The order here is the order on /work, and the homepage takes the first four
 * unless the studio names its own. Media lives in public/projects/<slug>/: cover.webp, film.mp4.
 */
export const projects: Project[] = [
  {
    slug: "boat-seafood",
    title: "Boat Seafood Restaurant",
    services: ["film", "social"],
    text: "A seafood house on the water, shown the way a guest arrives at it.",
    detail: {
      categories: ["Hospitality film", "Brand film"],
      client: "Boat Seafood Restaurant",
      location: "Waterfront Market, Dubai",
      approach:
        "Shot wide and slow, letting the terrace, the water and the bridge beyond do the work. The camera moves at walking pace and stops where a guest would stop — under the sign, at the rail, at a laid table — so the room reads as a place and not a set. Daylight is kept as found, warm at the end of service, and the grade holds the restaurant's navy and white against the sea.",
      deliverables: "A 31-second brand film, finished in 1080p with stereo sound.",
      film: { width: 1920, height: 1080, duration: 30.5 },
      seoTitle: "Boat Seafood Restaurant — hospitality brand film",
      seoDescription:
        "A brand film for Boat Seafood Restaurant at Waterfront Market, Dubai: terrace, open water and last light, shot at walking pace. Filmed and graded by ZORX Media.",
    },
  },
  {
    slug: "m10-resto",
    title: "M10 Resto",
    services: ["film", "social"],
    text: "Two people, one orange room, and the meal in between.",
    detail: {
      categories: ["Brand film", "Food and culture"],
      client: "M10 Resto",
      approach:
        "Filmed in 4K inside the restaurant's own colour: orange walls, tiled dado, steel chairs and the street beyond the glass. Long takes across the table keep the conversation central, and the camera stays at seated height so the room never looms over it. Subtitles carry the voice, and the grade leaves the neon sign to do the lighting it already does.",
      deliverables: "A 60-second film cut from a 4K original, delivered in 1080p with stereo sound.",
      film: { width: 1920, height: 1080, duration: 59.8 },
      seoTitle: "M10 Resto — restaurant brand film",
      seoDescription:
        "A 4K brand film for M10 Resto: one conversation across a table in an orange dining room, lit by the restaurant's own neon. Shot and graded by ZORX Media.",
    },
  },
  {
    slug: "pressd-cafe",
    title: "Press'd",
    services: ["film", "photography"],
    text: "High glass, slow coffee, and a pool beyond the window.",
    detail: {
      categories: ["Hospitality film", "Vertical"],
      client: "Press'd",
      approach:
        "Framed vertical for the feed and shot like stills: pendant lights against a double-height window, a cold-brew tower standing on glass, a folded napkin on a black table. The café's own daylight is left alone, so the whites stay cool and the brass stays warm. Each frame is held long enough to read before it cuts.",
      deliverables: "An 18-second vertical film in its native 9:16, finished at 1080×1920 with stereo sound.",
      film: { width: 1080, height: 1920, duration: 17.9 },
      seoTitle: "Press'd — café film for social",
      seoDescription:
        "A vertical café film for Press'd: double-height glass, cold brew and poolside light, framed 9:16 for the feed. Shot and graded by ZORX Media.",
    },
  },
  {
    slug: "dubai-halloween",
    title: "Halloween in the Community",
    services: ["film", "social"],
    text: "Pumpkin toss, popcorn, and a crowd that stayed until dark.",
    detail: {
      categories: ["Event film", "Community"],
      client: "Dubai Holding Community Management",
      approach:
        "Covered as it happened, with no setups and nothing asked of anyone. The camera works the booths at child height while the light lasts and lifts as it goes, so the film moves from afternoon games to a lit stage without a cut that announces it. The grade keeps the orange of the props and lets the evening go properly blue behind them.",
      deliverables: "A 31-second event film, finished in 1080p with stereo sound.",
      film: { width: 1920, height: 1080, duration: 30.2 },
      seoTitle: "Halloween in the Community — event film",
      seoDescription:
        "An event film of a community Halloween for Dubai Holding Community Management: booths, games and families from afternoon into evening. Filmed by ZORX Media.",
    },
  },
  {
    slug: "boat-waterfront",
    title: "Boat: Market to Table",
    services: ["film"],
    text: "From the market floor to the table it ends up on.",
    detail: {
      categories: ["Hospitality film", "Documentary"],
      client: "Boat Seafood Restaurant",
      location: "Waterfront Market, Dubai",
      approach:
        "One walk, held in a single register: in off the street under the sign, through the market hall where the fish is bought, and out into the dining room. The camera keeps moving so the two halves read as one trip rather than two locations, and the grade carries the market's cool overhead light into the warmer room without a visible break.",
      deliverables: "A 59-second film, finished in 1080p with stereo sound.",
      film: { width: 1920, height: 1080, duration: 59.2 },
      seoTitle: "Boat Seafood Restaurant — market to table film",
      seoDescription:
        "A walkthrough film for Boat Seafood Restaurant: in off the street, through Waterfront Market and into the dining room, held in one move. Shot by ZORX Media.",
    },
  },
  {
    slug: "m10-shop",
    title: "M10 Resto: The Shop",
    services: ["film", "social"],
    text: "The room itself, counted off in details.",
    detail: {
      categories: ["Vertical", "Brand film"],
      client: "M10 Resto",
      approach:
        "Vertical and still, built from fixed frames rather than moves: the orange corner, the framed poster, the window onto traffic, the tiled dado. Shot after dark so the interior lifts off the street behind it, and cut on the beat so a short piece still has a shape. It ends on the mark, held long enough to stay.",
      deliverables: "A 17-second vertical film in its native 9:16, finished at 1080×1920 with stereo sound.",
      film: { width: 1080, height: 1920, duration: 16.8 },
      seoTitle: "M10 Resto — vertical brand film",
      seoDescription:
        "A vertical film for M10 Resto built from fixed frames: orange walls, a framed poster and the street through the glass after dark. Shot and cut by ZORX Media.",
    },
  },
  {
    slug: "urban-crumb",
    title: "Urban Crumb",
    services: ["film", "social"],
    text: "A walk across the city, and the one meal worth walking for.",
    detail: {
      categories: ["Narrative short", "Food and culture"],
      approach:
        "Hand-held at eye level, so the street stays in frame as it is: traffic, paint, shopfronts and the light between buildings. The camera picks up one person at a doorway and stays with him, close enough to read the decision on his face and far enough to keep the city around him. The grade holds the warmth of the interior against flat afternoon daylight outside, and the cut slows down the moment he finally sits.",
      deliverables: "A 37-second film, finished in 1080p with stereo sound.",
      film: { width: 1920, height: 1080, duration: 37 },
      seoTitle: "Urban Crumb — narrative food film",
      seoDescription:
        "A short narrative film that follows one walk across the city to a single meal: street pace, hand-held camera and a warm interior grade. Shot and cut by ZORX Media.",
    },
  },
  {
    slug: "never-say-no",
    title: "Never Say No",
    services: ["film", "social"],
    text: "Five riders, one mountain pass, and no plan worth keeping.",
    detail: {
      categories: ["Travel film", "Adventure"],
      approach:
        "Filmed in 4K on the move: from the back of a bike, from the roadside, and on foot once the group stopped. Altitude gives you one take and whatever light there is, so the work went into choosing where to stand — the pass road, the stream crossing, the shrine on the far bank. The grade keeps the cold in the rock and the sky, and lets the riding jackets carry the only strong colour in the frame.",
      deliverables: "A 28-second film cut from a 4K original, delivered in 1080p with stereo sound.",
      film: { width: 1920, height: 1080, duration: 27.5 },
      seoTitle: "Never Say No — high-altitude travel film",
      seoDescription:
        "A travel film shot at altitude: five riders crossing a mountain pass, filmed in 4K on the move and graded cold. Directed, shot and finished by ZORX Media.",
    },
  },
  {
    slug: "better-version",
    title: "A Better Version",
    services: ["film"],
    text: "Before the result, the repetition.",
    detail: {
      categories: ["Fitness film", "Brand film"],
      approach:
        "Held in the gym's own light and kept low-key, because the room is a dark one and lifting it would flatten everything in it. Long lens, shallow focus, close on sweat, chalk and steel — then a hard cut to clean key light once the work starts paying off. One line of text on screen and nothing else, so breathing and the sound of the room carry the rest.",
      deliverables: "A 29-second film, finished in 1080p with stereo sound.",
      film: { width: 1920, height: 1080, duration: 29 },
      seoTitle: "A Better Version — fitness brand film",
      seoDescription:
        "A low-key fitness film shot in a working gym: long lens, hard side light and close detail on effort. Shot, cut and graded by ZORX Media.",
    },
  },
  {
    slug: "after-hours",
    title: "After Hours",
    services: ["film", "photography"],
    text: "One pair of shoes, from late light to neon.",
    detail: {
      categories: ["Product film", "Fashion"],
      approach:
        "Framed 4:3 and shot low, so the shoe sits in the frame the way it sits on the floor. Late daylight is used raw, straight through a window; after dark the signage does the lighting and the grade leaves the colour casts where they fell. Macro detail on stitching and sole is cut against a wide, quiet street, so the product reads without a single product shot.",
      deliverables: "A 14-second film in its native 4:3, finished at 1440×1080 with stereo sound.",
      film: { width: 1440, height: 1080, duration: 13.8 },
      seoTitle: "After Hours — footwear and street film",
      seoDescription:
        "A 4:3 footwear film running from late daylight into neon: macro detail, low angles and street light left as it was found. Shot and graded by ZORX Media.",
    },
  },
  {
    slug: "pour-over",
    title: "Pour Over",
    services: ["film", "social"],
    text: "Water, grounds, and the time it takes.",
    detail: {
      categories: ["Vertical", "Food and culture"],
      client: "Press' Café",
      approach:
        "Shot vertical and close, with the camera locked and the action allowed to finish: the kettle comes in, the pour lands, the level climbs on the scale. Cool daylight off the bar is left alone so steel and glass stay neutral, and the only warm thing in frame is the coffee. It ends on the mark, held still.",
      deliverables: "A 13-second vertical film in its native 9:16, finished at 1080×1920 with stereo sound.",
      film: { width: 1080, height: 1920, duration: 12.6 },
      seoTitle: "Press' Café — pour over reel",
      seoDescription:
        "A vertical reel for Press' Café: one pour over, shot close and locked off, finished 9:16 for the feed. Filmed and graded by ZORX Media.",
    },
  },
  {
    slug: "slow-bar",
    title: "Slow Bar",
    services: ["film", "social"],
    text: "A cold drip tower, and the sign above the door.",
    detail: {
      categories: ["Vertical", "Hospitality film"],
      client: "Press' Café",
      approach:
        "Two held frames and nothing else: the drip tower working on the counter, then the sign outside under its cluster of lamps. Both are shot from where a guest would see them, at the hour the lights come on. No move, no cut inside a shot — the piece is short enough that stillness reads as confidence.",
      deliverables: "A 17-second vertical film in its native 9:16, with stereo sound.",
      film: { width: 478, height: 850, duration: 17.1 },
      seoTitle: "Press' Café — slow bar reel",
      seoDescription:
        "A short vertical reel for Press' Café: the cold drip tower on the counter and the sign above the door at dusk. Filmed by ZORX Media.",
    },
  },
  {
    slug: "off-the-clock",
    title: "Off the Clock",
    services: ["film", "social"],
    text: "A studio, a counter and a crowd, inside one afternoon.",
    detail: {
      categories: ["Vertical", "Lifestyle"],
      client: "Press' Café",
      approach:
        "Cut as one run of a day rather than three locations: an aerial studio mid-session, the café counter and its menu, then an open-air crowd at the end of the light. Each shot is framed vertical and held just long enough to place you, and the grade keeps a common warmth across rooms that were lit nothing alike.",
      deliverables: "A 22-second vertical film in its native 9:16, finished at 1080×1920 with stereo sound.",
      film: { width: 1080, height: 1920, duration: 21.6 },
      seoTitle: "Press' Café — lifestyle reel",
      seoDescription:
        "A vertical lifestyle reel for Press' Café: an aerial studio, the café counter and an open-air crowd, cut as one afternoon. Shot and graded by ZORX Media.",
    },
  },
  {
    slug: "in-the-shade",
    title: "In the Shade",
    services: ["film", "social"],
    text: "Shade, bougainvillea, and an afternoon with nowhere to be.",
    detail: {
      categories: ["Lifestyle film", "Brand film"],
      approach:
        "Shot wide and low in hard afternoon sun, using the pergola's columns to break the light into bands and the bougainvillea to put colour at the top of frame. The subject is left to arrive, sit and eat without direction, so the piece keeps the pace of the hour it was filmed in. Highlights are held just off clipping and the sand carries the warmth.",
      deliverables: "A 26-second film, finished in 1080p with stereo sound.",
      film: { width: 1920, height: 1080, duration: 26.4 },
      seoTitle: "In the Shade — lifestyle film",
      seoDescription:
        "A lifestyle film shot in hard afternoon sun under a pergola: columns, bougainvillea and an unhurried hour. Filmed and graded by ZORX Media.",
    },
  },
  {
    slug: "low-light",
    title: "Low Light",
    services: ["film", "photography"],
    text: "A table, a glass, and almost no light at all.",
    detail: {
      categories: ["Still life", "Detail"],
      approach:
        "Exposed for the highlight and left dark everywhere else, so one source picks out the rim of the glass, the grain of the tray and the brass of the figure beside it. The camera barely moves; what changes is the hand entering frame. Shot deliberately at the bottom of the curve, where most of the picture is allowed to stay black.",
      deliverables: "An 18-second film, finished at 1276×718 with stereo sound.",
      film: { width: 1276, height: 718, duration: 18 },
      seoTitle: "Low Light — still life film",
      seoDescription:
        "A still-life film shot at the bottom of the exposure curve: one source, a glass of tea and a brass figure on a dark table. Filmed by ZORX Media.",
    },
  },
  {
    slug: "sand-road",
    title: "Sand Road",
    services: ["film", "social"],
    text: "A classic Mini, an empty road, and the last hour of light.",
    detail: {
      categories: ["Automotive", "Lifestyle film"],
      approach:
        "Shot low and wide so the car sits against open sand with nothing competing against it. The camera works from outside for the arrival, then moves inside for the drive, keeping the wing mirror and the windscreen frame in shot so the road is always read from the driver's seat. Graded warm and slightly faded, the way the hour already looked.",
      deliverables: "A 22-second film in its native 4:3, at 960×720 with stereo sound.",
      film: { width: 960, height: 720, duration: 21.9 },
      seoTitle: "Sand Road — classic car film",
      seoDescription:
        "A lifestyle film shot at golden hour on a desert road: a classic Mini, an empty highway and the drive out. Filmed and graded by ZORX Media.",
    },
  },
  {
    slug: "promenade",
    title: "Promenade",
    services: ["film", "social"],
    text: "Palms, towers, and a walk that goes nowhere in particular.",
    detail: {
      categories: ["City film", "Lifestyle"],
      approach:
        "A short city piece built from level, unhurried frames: the palm line, the painted wall, the steps down to the sand. Nothing is staged and no one is directed, so the crowd moves through the shot at its own speed. The grade keeps late sun on the towers and lets the shade go cool.",
      deliverables: "An 11-second film, at 1276×718 with stereo sound.",
      film: { width: 1276, height: 718, duration: 11.1 },
      seoTitle: "Promenade — city lifestyle film",
      seoDescription:
        "A short city film along a beachfront promenade: palm lines, towers and an unhurried crowd at the end of the day. Filmed and graded by ZORX Media.",
    },
  },
  {
    slug: "viewfinder",
    title: "Viewfinder",
    services: ["film", "photography"],
    text: "Someone else behind a camera, for once.",
    detail: {
      categories: ["Portrait film", "Documentary"],
      approach:
        "Near-monochrome by choice, so the white of the canopy and the shirt carry the frame and the city behind stays as texture. Shot slightly below eye line and close enough to watch the hands work, holding each setup long enough for the subject to forget the camera. The only cut is on the shutter.",
      deliverables: "A 13-second film, at 1276×718 with stereo sound.",
      film: { width: 1276, height: 718, duration: 13 },
      seoTitle: "Viewfinder — portrait film",
      seoDescription:
        "A short near-monochrome portrait film of a photographer at work: canopy, hands and the city held as texture. Filmed and graded by ZORX Media.",
    },
  },
];

/**
 * The four on the homepage, by slug, newest client work first. Separate from the order of
 * `projects` on purpose, so /work can grow without changing the homepage. The Content Studio's
 * own selection takes over once a database is configured.
 */
export const featured = ["boat-seafood", "m10-resto", "pressd-cafe", "dubai-halloween"];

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
