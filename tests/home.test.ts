import { existsSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GENERATORS, isNewGenerator, newestGenerators } from "@/generators";
import { browserCacheControl } from "@/lib/browserCache";
import { COLLECTION_IDS, collectionsFrom, coverOf } from "@/lib/collections";
import { validateManifest } from "@/lib/gallery";
import { getSampleItems } from "@/lib/galleryData";
import { ART_FILES, HOME_ART, HOME_ART_BUDGET, homeArtPath } from "@/lib/homeArt";

const read = (p: string): string => readFileSync(p, "utf8");

describe("newest looks", () => {
  it("are the last ones registered, newest first", () => {
    expect(newestGenerators(3).map((g) => g.id)).toEqual(GENERATORS.slice(-3).map((g) => g.id).reverse());
    expect(isNewGenerator(GENERATORS.at(-1)!.id)).toBe(true);
    expect(isNewGenerator(GENERATORS[0]!.id)).toBe(false);
  });

  // This is what makes a new look reach the home page: without its pictures the tests fail.
  const files = newestGenerators(HOME_ART.looks).flatMap((g) => ART_FILES.map(([shape, ext]) => [g.id, shape, ext] as const));
  it.each(files)("%s %s %s is ready for the home page and under budget", (look, shape, ext) => {
    const file = `public${homeArtPath(look, shape, ext)}`;
    expect(existsSync(file), `${file} is missing: run npm run home:art`).toBe(true);
    expect(statSync(file).size).toBeLessThanOrEqual(HOME_ART_BUDGET(shape, ext));
  });
});

describe("collections", () => {
  const drive = validateManifest(JSON.parse(read("src/data/drive-snapshot.json")), "snapshot");
  const items = [...drive, ...getSampleItems()], all = collectionsFrom(items);

  it("put every wallpaper in exactly one set", () => {
    const ids = all.flatMap((c) => c.items.map((i) => i.id));
    expect(ids).toHaveLength(items.length);
    expect(new Set(ids).size).toBe(items.length);
  });

  it("start with the packs, then the newest look, and all have a page", () => {
    expect(all.slice(0, 3).map((c) => c.pack)).toEqual([true, true, false]);
    expect(all[2]!.id).toBe(GENERATORS.at(-1)!.id);
    expect(all.map((c) => c.id).sort()).toEqual([...COLLECTION_IDS].sort());
    for (const g of GENERATORS) expect(all.some((c) => c.id === g.id), `${g.id} has no samples: run npm run samples`).toBe(true);
  });

  it("have different pictures on the cover, and leave out empty sets", () => {
    for (const c of all) { const ids = coverOf(c).map((i) => i.id); expect(ids).toHaveLength(c.pack ? 6 : 2); expect(new Set(ids).size).toBe(ids.length); }
    expect(collectionsFrom(getSampleItems()).some((c) => c.pack)).toBe(false);
  });
});

describe("browser caching", () => {
  it("makes browsers check pages, and leaves the API and files alone", () => {
    const page = "s-maxage=3600, stale-while-revalidate=2592000";
    expect(browserCacheControl("/", page)).toBe("public, max-age=0, must-revalidate");
    expect(browserCacheControl("/gallery/koi", page)).toBe("public, max-age=0, must-revalidate");
    expect(browserCacheControl("/api/render", page)).toBe(page);
    expect(browserCacheControl("/icons/a.png", "public, max-age=86400")).toBe("public, max-age=86400");
    expect(browserCacheControl("/", null)).toBeNull();
  });
});

describe("home and gallery copy", () => {
  it.each(["src/app/page.tsx", "src/components/HomeHero.tsx", "src/components/HeroStage.tsx", "src/app/gallery/page.tsx", "src/app/gallery/[collection]/page.tsx", "src/lib/collections.ts"])("%s has no em or en dashes and no <em>", (p) => {
    expect(read(p)).not.toMatch(/[–—]/);
    expect(read(p)).not.toContain("<em>");
  });

  it("keeps the h1", () => {
    expect(read("src/components/HomeHero.tsx")).toContain("Wallpapers grown from a seed.");
  });
});
