/**
 * The pictures at the top of the home page: the newest looks, pre-rendered by `npm run home:art` (which
 * `npm run samples` also runs). Shared by the script, the hero and the tests so names and sizes always agree.
 */
export const HOME_ART = {
  /** How many of the newest looks the hero shows. */
  looks: 5,
  wide: { w: 1920, h: 1200 },
  wideSmall: { w: 1280, h: 800 },
  tall: { w: 900, h: 1950 },
  thumb: { w: 240, h: 150 },
  tallQuery: "(max-aspect-ratio: 2/3)",
} as const;

export type ArtShape = "wide" | "wide-1280" | "tall" | "thumb";
export type ArtExt = "avif" | "webp";

/** Every file one look needs. The thumbnail is small enough to be WebP only. */
export const ART_FILES: readonly (readonly [ArtShape, ArtExt])[] = [
  ["wide", "avif"], ["wide", "webp"], ["wide-1280", "avif"], ["wide-1280", "webp"], ["tall", "avif"], ["tall", "webp"], ["thumb", "webp"],
];

export const homeArtPath = (look: string, shape: ArtShape, ext: ArtExt): string => `/home/${look}-${shape}.${ext}`;

/** Size budgets in bytes, checked by the script and the tests. */
export const HOME_ART_BUDGET = (shape: ArtShape, ext: ArtExt): number =>
  shape === "thumb" ? 12_000 : ext === "webp" ? 420_000 : shape === "tall" ? 160_000 : 260_000;
