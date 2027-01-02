/**
 * The pictures at the top of the home page: the first preset of each of the newest looks, without text.
 *   npm run home:art   → public/home/<look>-{wide,wide-1280,tall,thumb}.{avif,webp}
 * Files of looks that are no longer among the newest are removed. Smaller sizes are resized from the
 * 1920 render, so the composition is identical. Quality steps down by 5 (floor 40) until a file fits its budget.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { newestGenerators, renderWallpaper, resolveParams } from "../src/generators";
import { ART_FILES, HOME_ART, HOME_ART_BUDGET, homeArtPath, type ArtExt, type ArtShape } from "../src/lib/homeArt";
import { svgToPngBuffer } from "../src/lib/server/rasterize";

async function encode(png: Buffer, shape: ArtShape, ext: ArtExt): Promise<Buffer> {
  const budget = HOME_ART_BUDGET(shape, ext);
  for (let quality = ext === "avif" ? 58 : 80; ; quality -= 5) {
    const img = sharp(png);
    const buf = await (ext === "avif" ? img.avif({ quality, effort: 6 }) : img.webp({ quality, effort: 6 })).toBuffer();
    if (buf.length <= budget) return buf;
    if (quality <= 40) throw new Error(`${shape}.${ext} is ${buf.length} bytes at quality ${quality}, over the ${budget} budget`);
  }
}

mkdirSync("public/home", { recursive: true });
const keep = new Set<string>();
for (const gen of newestGenerators(HOME_ART.looks)) {
  const params = resolveParams(gen, gen.presets[0]?.id, { "text.none": true });
  const wide = svgToPngBuffer(renderWallpaper(gen, params, HOME_ART.wide));
  const resized = (s: { w: number; h: number }) => sharp(wide).resize(s.w, s.h).png().toBuffer();
  const pngs: Record<ArtShape, Buffer> = {
    wide, "wide-1280": await resized(HOME_ART.wideSmall), thumb: await resized(HOME_ART.thumb),
    tall: svgToPngBuffer(renderWallpaper(gen, params, HOME_ART.tall)),
  };
  await Promise.all(ART_FILES.map(async ([shape, ext]) => {
    const path = homeArtPath(gen.id, shape, ext), buf = await encode(pngs[shape], shape, ext);
    writeFileSync(`public${path}`, buf);
    keep.add(path.slice("/home/".length));
    console.log(`✓ public${path}  ${(buf.length / 1024).toFixed(0)} KB`);
  }));
}
for (const f of readdirSync("public/home")) if (!keep.has(f)) rmSync(`public/home/${f}`);
