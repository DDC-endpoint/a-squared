// The studio's work, built from Ashen Attanayake's Behance portfolio (asquared's own work).
// src/data/work.json is generated with the assets in public/work/<slug>/. Project names, clients
// and years are DRAFTS: Behance has no titles, and years come from upload dates.
// Confirm or correct each entry with the client.

import work from "./work.json";

export type Craft = "Film" | "Photography" | "Design";
export const CRAFTS: Craft[] = ["Film", "Photography", "Design"];

export type Image = { src: string; w: number; h: number };

export type Project = {
  slug: string;
  name: string;
  client: string;
  craft: Craft;
  year: number;
  still: string;          // 2.39:1 frame, 2400x1004
  alt: string;
  preview: string | null; // short muted clip, 1280x720
  film: string | null;    // YouTube id of the full film, if public
  gallery: Image[];
  featured: boolean;
};

export const projects = work as Project[];
export const featured = projects.filter((p) => p.featured);

export const projectHref = (slug: string) => `/studio/${slug}`;
export const findProject = (slug: string) => projects.find((p) => p.slug === slug);
export const nextProject = (slug: string) => {
  const i = projects.findIndex((p) => p.slug === slug);
  return projects[(i + 1) % projects.length];
};
