import { GENERATORS, isNewGenerator } from "@/generators";
import type { GalleryItem } from "./gallery";

/** A set of wallpapers that belong together: one look, or one half of the Cutting Mat pack on Google Drive. */
export interface Collection {
  id: string;
  title: string;
  text: string;
  /** The look it was made with. */
  generator: string;
  /** True for the Drive packs, which are larger and get a wider card. */
  pack: boolean;
  isNew: boolean;
  items: GalleryItem[];
}

export const isPhone = (i: { width: number; height: number }): boolean => i.height > i.width;

const PACKS = [
  {
    id: "cutting-mat-six-colours",
    title: "Cutting Mat, six colours",
    text: "Drafting-table mats in black, blue, cream, green, orange and silver. Each comes as a bold grid, as dots and in slanted light, with a line about code or without one.",
    has: (i: GalleryItem) => i.presetId !== null,
  },
  {
    id: "cutting-mat-window-light",
    title: "Cutting Mat, window light",
    text: "Mats with the shadow of a window falling across them, for desktop and phone, with or without text.",
    has: (i: GalleryItem) => i.presetId === null,
  },
] as const;

export const PACK_IDS: readonly string[] = PACKS.map((p) => p.id);

/** Every collection id, for building the pages. The packs are listed even when Drive can't be reached. */
export const COLLECTION_IDS: readonly string[] = [...PACK_IDS, ...GENERATORS.map((g) => g.id)];

/** Groups wallpapers into collections: the packs first, then every look, newest first. Empty ones are left out. */
export function collectionsFrom(items: readonly GalleryItem[]): Collection[] {
  const drive = items.filter((i) => i.source === "drive"), samples = items.filter((i) => i.source === "samples");
  const packs = PACKS.map(({ has, ...p }): Collection => ({ ...p, generator: "cutting-mat", pack: true, isNew: false, items: drive.filter(has) }));
  const looks = [...GENERATORS].reverse().map((g): Collection => ({
    id: g.id, title: g.name, text: g.description, generator: g.id, pack: false, isNew: isNewGenerator(g.id), items: samples.filter((i) => i.generator === g.id),
  }));
  return [...packs, ...looks].filter((c) => c.items.length);
}

/**
 * Pictures for a collection's card. A look shows a desktop and a phone wallpaper. A pack shows `count`
 * desktop ones spread over the set, so that its colours show. The text-free half repeats those colours.
 */
export function coverOf(c: Collection, count = 6): GalleryItem[] {
  const wide = c.items.filter((i) => !isPhone(i));
  if (!c.pack) return [wide[0], c.items.find(isPhone) ?? wide[1]].filter((i): i is GalleryItem => !!i);
  const worded = wide.filter((i) => !i.hasTextFree), from = worded.length >= count ? worded : wide, n = Math.min(count, from.length);
  return Array.from({ length: n }, (_, i) => from[Math.floor((i * from.length) / n)]!);
}
