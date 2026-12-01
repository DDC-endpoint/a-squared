// What asquared offers. DRAFT copy and service lists: written from the portfolio (brand and event
// films, portraits, weddings, events, key art and campaigns). Confirm with the client before launch.

import type { Craft } from "./projects";

export type CraftOffer = {
  craft: Craft;
  line: string;
  services: string[];
  still: string; // a 2.39:1 frame from a project in that craft
};

export const OFFER: CraftOffer[] = [
  {
    craft: "Film",
    line: "Brand films and commercials, shot and finished in house.",
    services: ["Brand films", "Commercials", "Event films", "Editing", "Colour grading"],
    still: "/work/waves/still.webp",
  },
  {
    craft: "Photography",
    line: "Portraits, weddings, events and campaign stills.",
    services: ["Portraits", "Weddings", "Events and sport", "Campaign stills", "Retouching"],
    still: "/work/portraits/still.webp",
  },
  {
    craft: "Design",
    line: "Key art, identities and campaigns that match the footage.",
    services: ["Key art and posters", "Brand identity", "Social campaigns", "Motion graphics", "Event branding"],
    still: "/work/mintpay/still.webp",
  },
];

export type Phase = {
  name: string;
  tagline: string;
  services: { name: string; crafts: Craft[] }[];
};

export const PHASES: Phase[] = [
  {
    name: "Pre-production",
    tagline: "The idea, the words and the plan, before a camera rolls.",
    services: [
      { name: "Concept development", crafts: ["Film", "Photography", "Design"] },
      { name: "Scriptwriting", crafts: ["Film"] },
      { name: "Storyboarding", crafts: ["Film", "Design"] },
      { name: "Location scouting", crafts: ["Film", "Photography"] },
      { name: "Casting", crafts: ["Film", "Photography"] },
    ],
  },
  {
    name: "Production",
    tagline: "The shoot: light, lens and the people in front of it.",
    services: [
      { name: "Direction", crafts: ["Film"] },
      { name: "Cinematography", crafts: ["Film"] },
      { name: "Photography", crafts: ["Photography"] },
      { name: "Production design", crafts: ["Film", "Photography"] },
      { name: "Event coverage", crafts: ["Film", "Photography"] },
    ],
  },
  {
    name: "Post-production",
    tagline: "Where the story is cut, coloured and finished.",
    services: [
      { name: "Editing", crafts: ["Film"] },
      { name: "Colour grading", crafts: ["Film", "Photography"] },
      { name: "Sound design", crafts: ["Film"] },
      { name: "Motion graphics", crafts: ["Film", "Design"] },
      { name: "Retouching", crafts: ["Photography"] },
      { name: "Key art and design", crafts: ["Design"] },
    ],
  },
];
