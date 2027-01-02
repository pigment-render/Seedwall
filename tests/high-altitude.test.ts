import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { XMLValidator } from "fast-xml-parser";
import { getGenerator, renderWallpaper, resolveParams } from "@/generators";
import { SKIES, skyHref, type SkyId } from "@/generators/shared/skies";
import { embedPhotos, hasPhotos } from "@/lib/photos";
import { inlinePhotoFiles } from "@/lib/server/photoFiles";
import { svgToPngBuffer } from "@/lib/server/rasterize";
import { wallpaperResponse } from "@/lib/server/imageResponse";

const g = getGenerator("high-altitude")!;
const IDS = Object.keys(SKIES) as SkyId[];
const draw = (over: Record<string, unknown> = {}, size = { w: 1200, h: 750 }) => renderWallpaper(g, resolveParams(g, g.presets[0]!.id, over), size);
const clean = (svg: string) => {
  expect(XMLValidator.validate(svg)).toBe(true);
  expect(svg).not.toMatch(/NaN|undefined|Infinity/);
};

describe("high altitude", () => {
  it.each(IDS)("%s has both photo files, with the proportions the look expects", async (id) => {
    for (const side of [1000, 3000]) {
      const file = `public${skyHref(id, side)}`;
      expect(existsSync(file)).toBe(true);
      const m = await sharp(file).metadata();
      expect(m.width! / m.height!).toBeCloseTo(SKIES[id].w / SKIES[id].h, 2);
    }
  });

  it.each(IDS)("%s always covers the whole canvas", (sky) => {
    for (const pan of [-1, 0, 1]) for (const size of [{ w: 390, h: 844 }, { w: 1200, h: 750 }, { w: 3440, h: 1000 }]) {
      const svg = draw({ sky, pan }, size);
      clean(svg);
      const [x, y, w, h] = svg.match(/<image [^>]*x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/)!.slice(1).map(Number) as [number, number, number, number];
      expect(x).toBeLessThanOrEqual(0.02); expect(y).toBeLessThanOrEqual(0.02);
      expect(x + w).toBeGreaterThanOrEqual(size.w - 0.05); expect(y + h).toBeGreaterThanOrEqual(size.h - 0.05);
    }
  });

  it("renders every jet at the extremes of every angle, flying both ways", () => {
    for (const jet of ["twin", "delta", "stealth"]) for (const heading of [-60, 0, 70]) for (const climb of [-30, 60]) for (const bank of [-60, 0, 90]) for (const left of [false, true])
      clean(draw({ jet, heading, climb, bank, left, count: 1 }));
  });

  it("turns flames and trails off", () => {
    const svg = draw({ flame: 0, trails: 0, accent: "#12ab34" });
    clean(svg);
    expect(draw({ accent: "#12ab34" })).toContain("#12ab34");
    for (const s of ["ha-t0", "#12ab34"]) expect(svg).not.toContain(s);
  });

  it("draws outlines: the ink colour is used once, through a mask, and the photo stays visible inside the jets", () => {
    const svg = draw({ ink: "#ab12cd", body: 0 });
    expect(svg.match(/#ab12cd/g)).toHaveLength(1);
    expect(svg).toContain('fill="#ab12cd" mask="url(#ha-ink)"');
  });

  it("has text by default, and can go without it", () => {
    for (const p of g.presets) expect(resolveParams(g, p.id, {})["text.line1"]).toBeTruthy();
    expect(draw()).toContain("Above it all.");
    expect(draw({ "text.none": true })).not.toMatch(/<text|ha-pool/);
  });

  it("rasterises with jets partly or fully off the screen", () => {
    // A group with its own opacity that lands outside the canvas crashes resvg, which takes the process with it.
    for (const across of [-50, 50]) for (const up of [-50, 50]) svgToPngBuffer(draw({ across, up, scale: 2, flame: 1 }, { w: 300, h: 650 }));
  });

  it("covers the whole phone screen: a mask inside a mask is cut short by resvg", async () => {
    const one = (o: Record<string, unknown>) => sharp(svgToPngBuffer(draw({ sky: "sunbreak", ink: "#00ff00", body: 0.4, count: 3, across: 0, heading: 48, trails: 0, flame: 0, ...o }, { w: 300, h: 650 }))).extract({ left: 200, top: 0, width: 100, height: 400 }).raw().toBuffer();
    const a = await one({}), b = await one({ weight: 0.4, body: 0 });
    expect(a.equals(b)).toBe(false);
  });

  it("links one photo, and uses the small one for thumbnails", () => {
    expect(draw().match(/href="\/skies\//g)).toHaveLength(1);
    expect(draw()).toContain("rose-peak-small.jpg");
    expect(draw({}, { w: 2560, h: 1440 })).toContain('"/skies/rose-peak.jpg"');
  });
});

describe("photos in exported files", () => {
  it("are embedded, and a failed load is an error rather than a missing sky", async () => {
    const out = await embedPhotos(draw(), async (p) => `data:test,${p}`);
    expect(out).toContain('href="data:test,/skies/rose-peak-small.jpg"');
    expect(hasPhotos(out)).toBe(false);
    await expect(embedPhotos(draw(), () => Promise.reject(new Error("offline")))).rejects.toThrow("offline");
    expect(await embedPhotos("<svg/>", () => Promise.reject(new Error("unused")))).toBe("<svg/>");
  });

  it("reach the image API's SVG", async () => {
    const res = await wallpaperResponse("high-altitude", resolveParams(g, "over-the-andes", {}), { w: 800, h: 500 }, "svg", "no-store", "x");
    const svg = await res.text();
    expect(svg).toContain("data:image/jpeg;base64,");
    expect(hasPhotos(svg)).toBe(false);
    expect(XMLValidator.validate(svg)).toBe(true);
  });

  it("show up in the PNG", async () => {
    // The lower part of the Andes photo is dark rock; without the photo it would be the pale haze colour.
    const { data } = await sharp(svgToPngBuffer(draw({ sky: "andes" }, { w: 600, h: 375 }))).extract({ left: 60, top: 320, width: 200, height: 40 }).resize(1, 1).raw().toBuffer({ resolveWithObject: true });
    expect(data[0]!).toBeLessThan(110);
    expect(inlinePhotoFiles('<image href="/skies/none.jpg"/>')).toBe('<image href="/skies/none.jpg"/>');
  });
});
