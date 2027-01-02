import type { Pt2, Pt3 } from "./jets";

/**
 * Photographs of real skies, found through Openverse. All are CC0 (public domain dedication), so they
 * may be used in wallpapers without limits; the photographers are credited on the guide page and in
 * public/skies/CREDITS.md. Positions are fractions of the photo, measured from its top left corner.
 */
export type SkyId = "andes" | "rose-peak" | "sunbreak" | "blue-front";

export interface Sky {
  name: string;
  author: string;
  source: string;
  w: number;
  h: number;
  /** Where the sun is, or the brightest part of the sky, and how strong its glare is over the jets. */
  sun: Pt2;
  glare: number;
  /** Direction towards the light on screen: X right, Y up, Z towards you. Negative Z is backlight. */
  light: Pt3;
  sunColor: string;
  /** Light from above and light bounced from below. */
  above: string;
  below: string;
  /** What distance fades the jets towards. */
  haze: string;
  trail: string;
  /** Which part of the photo a tall, narrow screen shows. */
  focus: number;
  /** Lowest place for the jets. */
  floor: number;
  /** Solid things the jets can fly behind, and the height where the nearest cloud starts to cover them. */
  front?: readonly Pt2[];
  cloud?: readonly [from: number, full: number];
}

const SUMMIT: readonly Pt2[] = [
  [0.283, 0.718], [0.296, 0.703], [0.311, 0.674], [0.325, 0.647], [0.342, 0.621], [0.364, 0.6], [0.38, 0.577], [0.401, 0.565], [0.415, 0.56], [0.429, 0.552], [0.4425, 0.54], [0.458, 0.534], [0.47, 0.539],
  [0.474, 0.527], [0.486, 0.505], [0.501, 0.48], [0.517, 0.4636], [0.539, 0.458], [0.5545, 0.462], [0.564, 0.4566], [0.586, 0.457], [0.6, 0.471], [0.6134, 0.497], [0.623, 0.521], [0.632, 0.547], [0.637, 0.568],
  [0.651, 0.591], [0.666, 0.607], [0.676, 0.623], [0.69, 0.631], [0.696, 0.6445], [0.69, 0.72],
];

export const SKIES: Record<SkyId, Sky> = {
  andes: {
    name: "Andes", author: "Julian Mora", source: "https://commons.wikimedia.org/wiki/File:Sea_of_clouds_behind_mountains_(Unsplash).jpg",
    w: 3742, h: 2495, sun: [0.2, -0.1], glare: 0, light: [-0.45, 0.8, 0.4], sunColor: "#fff6e6", above: "#7fa6c4", below: "#b9c6d2", haze: "#b4c6d6", trail: "#ffffff", focus: 0.4, floor: 0.62,
  },
  "rose-peak": {
    name: "Rose peak", author: "Cédric Servay", source: "https://commons.wikimedia.org/wiki/File:Mighty_peak_above_clouds_(Unsplash).jpg",
    w: 3840, h: 2560, sun: [0.8, 0.3], glare: 0.12, light: [0.62, 0.68, 0.28], sunColor: "#fff0e6", above: "#c9b4c0", below: "#a98f99", haze: "#efdfe3", trail: "#fffafa", focus: 0.53, floor: 0.6, front: SUMMIT, cloud: [0.66, 0.76],
  },
  sunbreak: {
    name: "Sunbreak", author: "Sebastien Gabriel", source: "https://commons.wikimedia.org/wiki/File:Sea_of_clouds_(Stocksnap).jpg",
    w: 3840, h: 2091, sun: [0.455, 0.56], glare: 0.5, light: [0.05, 0.5, -0.86], sunColor: "#ffe2b0", above: "#8fa6bd", below: "#a88a66", haze: "#f3dcc0", trail: "#fff4e2", focus: 0.46, floor: 0.66, cloud: [0.72, 0.9],
  },
  "blue-front": {
    name: "Blue front", author: "Anton Gudkov", source: "https://commons.wikimedia.org/wiki/File:Sun_above_clouds_(Unsplash).jpg",
    w: 3840, h: 2160, sun: [0.84, 0.1], glare: 0.45, light: [0.66, 0.66, -0.12], sunColor: "#f4fbff", above: "#3f7fc0", below: "#24405e", haze: "#8fb6da", trail: "#f6fbff", focus: 0.62, floor: 0.62,
  },
};

/** The photo's file. Small canvases (thumbnails) get the small copy. */
export const skyHref = (id: SkyId, longSide: number): string => `/skies/${id}${longSide > 2000 ? "" : "-small"}.jpg`;
