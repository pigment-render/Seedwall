/**
 * Looks link photographs by site path (/skies/…) to keep their SVG small. That works on a page of this
 * site, but not in a saved file, an <img> or resvg, so those embed the photo in the SVG first.
 */
const PHOTO = /href="(\/skies\/[a-z-]+\.jpg)"/g;

export const hasPhotos = (svg: string): boolean => svg.includes('href="/skies/');

/** Replaces each linked photo with what `load` returns for its path: a data: URL. */
export async function embedPhotos(svg: string, load: (path: string) => Promise<string>): Promise<string> {
  const paths = [...new Set([...svg.matchAll(PHOTO)].map((m) => m[1]!))];
  const urls = new Map(await Promise.all(paths.map(async (p) => [p, await load(p)] as const)));
  return svg.replace(PHOTO, (_, p: string) => `href="${urls.get(p)!}"`);
}
