/**
 * A contact sheet: every preset of one look in one picture, to judge them side by side.
 *   npx tsx scripts/look-sheet.ts <id> desktop out.png
 *   npx tsx scripts/look-sheet.ts <id> phone out.png
 *   npx tsx scripts/look-sheet.ts <id> phone out.png '[{"preset":"dusk","seed":4},{"preset":"dusk","seed":5}]'
 */
import sharp from "sharp";
import { getGenerator, renderWallpaper, resolveParams } from "../src/generators";
import type { ParamValue } from "../src/generators/types";
import { svgToPngBuffer } from "../src/lib/server/rasterize";

const SHAPES = { desktop: { w: 1440, h: 900, cols: 2 }, phone: { w: 590, h: 1278, cols: 4 } } as const;

const [id, shape, out, tries] = process.argv.slice(2);
const look = getGenerator(id ?? "");
if (!look || !out || (shape !== "desktop" && shape !== "phone")) throw new Error("Usage: look-sheet.ts <id> desktop|phone <out.png> ['<json>']");

const { w, h, cols } = SHAPES[shape];
const sets: Record<string, ParamValue>[] = tries ? JSON.parse(tries) : look.presets.map((p) => ({ preset: p.id }));
const tiles = sets.map(({ preset, ...overrides }) => svgToPngBuffer(renderWallpaper(look, resolveParams(look, String(preset ?? look.presets[0]!.id), overrides), { w, h })));
const GAP = 16;
await sharp({ create: { width: cols * (w + GAP) - GAP, height: Math.ceil(tiles.length / cols) * (h + GAP) - GAP, channels: 3, background: "#777" } })
  .composite(tiles.map((input, i) => ({ input, left: (i % cols) * (w + GAP), top: Math.floor(i / cols) * (h + GAP) })))
  .png()
  .toFile(out);
console.log(`${look.presets.length} presets: ${look.presets.map((p) => p.id).join(", ")} → ${out}`);
