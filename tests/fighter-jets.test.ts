import { describe, expect, it } from "vitest";
import { XMLValidator } from "fast-xml-parser";
import { getGenerator, renderWallpaper, resolveParams } from "@/generators";
import { JET_IDS } from "@/generators/shared/jets";

const DESK = { w: 1600, h: 1000 }, PHONE = { w: 390, h: 844 };
const draw = (id: string, over: Record<string, unknown>, size = DESK, preset?: string) => {
  const g = getGenerator(id)!;
  return renderWallpaper(g, resolveParams(g, preset ?? g.presets[0]!.id, over), size);
};
const clean = (svg: string) => {
  expect(XMLValidator.validate(svg)).toBe(true);
  expect(svg).not.toMatch(/NaN|undefined|Infinity/);
};
/** Corner points of the solid jet faces, which are the only paths with a matching fill and stroke. */
const facePoints = (svg: string): [number, number][] =>
  [...svg.matchAll(/<path d="([^"]+)" fill="(#\w+)" stroke="\2"/g)].flatMap((m) => [...m[1]!.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((q): [number, number] => [Number(q[1]), Number(q[2])]));

describe("afterburner", () => {
  it.each(JET_IDS)("draws %s in every view and backdrop", (jet) => {
    for (const view of ["both", "side", "top"]) for (const backdrop of ["none", "grid", "flow"]) for (const size of [DESK, PHONE])
      clean(draw("afterburner", { jet, view, backdrop, dims: true, flame: 1, tilt: 30 }, size));
  });

  it("gives each jet its own drawing", () => {
    expect(new Set(JET_IDS.map((jet) => draw("afterburner", { jet }))).size).toBe(3);
  });

  it("drops dimension labels that would be too small to read", () => {
    expect(draw("afterburner", { dims: true })).toContain("18900");
    expect(draw("afterburner", { dims: true }, { w: 320, h: 240 })).not.toContain("<text");
  });
});

describe("formation", () => {
  it.each(["vic", "echelon", "diamond"])("keeps 1 to 9 jets on the canvas in %s", (shape) => {
    for (let count = 1; count <= 9; count++) for (const size of [DESK, PHONE]) {
      const svg = draw("formation", { shape, count, jet: "mixed" }, size);
      clean(svg);
      const pts = facePoints(svg);
      expect(pts.length).toBeGreaterThan(100 * count);
      for (const [x, y] of pts) expect(x >= 0 && x <= size.w && y >= 0 && y <= size.h, `${count} jets at ${x},${y}`).toBe(true);
    }
  });

  it("renders at the extremes of every angle", () => {
    for (const heading of [-60, 0, 70]) for (const climb of [-20, 50]) for (const bank of [-40, 0, 80]) clean(draw("formation", { heading, climb, bank }));
  });

  it("turns flames, trails, sun and stars off", () => {
    const svg = draw("formation", { flame: 0, trails: 0, sunSize: 0, stars: 0 });
    clean(svg);
    expect(svg).not.toContain("fm-burn");
    expect(svg).not.toContain("fm-t0");
  });

  it("moves the jets below a quote at the top", () => {
    const top = (o: Record<string, unknown>) => Math.min(...facePoints(draw("formation", o)).map((p) => p[1]));
    expect(top({ "text.none": false, "text.position": "upper" })).toBeGreaterThan(top({ "text.none": true }));
  });
});
