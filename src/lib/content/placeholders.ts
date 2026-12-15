/**
 * Everything here is temporary and original. Replace this file when ZORX
 * supplies real projects, services and footage; components only see the types.
 */
const art = ["orbit", "fold", "signal", "tide", "stack", "lens"] as const;
type Art = (typeof art)[number];

export const still = (name: Art, tall = false) => `/placeholder/stills/${name}${tall ? "-tall" : ""}.webp`;
export const loop = (name: Art) => ({ desktop: `/placeholder/loops/${name}.mp4`, phone: `/placeholder/loops/${name}-phone.mp4`, poster: still(name) });

export const film = { src: "/placeholder/loops/film.mp4", poster: still("orbit"), title: "Placeholder film", ratio: 1.6 };

export const services = [
  { slug: "a", name: "Service A" },
  { slug: "b", name: "Service B" },
  { slug: "c", name: "Service C" },
  { slug: "d", name: "Service D" },
];

export type Project = { slug: string; title: string; services: string[]; art: Art };
const tags = [["a", "b"], ["b"], ["c"], ["a", "d"], ["d"], ["b", "c"], ["a"], ["c", "d"], ["b", "d"]];
export const projects: Project[] = tags.map((t, i) => ({
  slug: `project-${String(i + 1).padStart(2, "0")}`,
  title: `Project ${String(i + 1).padStart(2, "0")}`,
  services: t,
  art: art[i % art.length]!,
}));

const object = (name: string, w: number, h: number) => ({ src: `/placeholder/objects/${name}.svg`, w, h });
export const objects = [
  object("frame", 240, 180),
  object("cursor", 170, 210),
  object("play", 200, 200),
  object("bars", 230, 170),
  object("aperture", 200, 200),
  object("wave", 250, 150),
  object("sheet", 190, 230),
  object("burst", 210, 210),
  object("toggle", 240, 150),
  object("curve", 240, 190),
];
