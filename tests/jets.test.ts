import { describe, expect, it } from "vitest";
import { JETS, JET_IDS, jetBottom, jetMesh, jetTop, quadAt, type Pt3 } from "@/generators/shared/jets";

const normal = (p: Pt3[]): Pt3 => {
  const [a, b, c] = [p[0]!, p[1]!, p[2]!];
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
};

describe.each(JET_IDS)("%s", (id) => {
  const jet = JETS[id];

  it("has stations in order from nose to tail", () => {
    for (const list of [jet.body, jet.canopy])
      for (let i = 1; i < list.length; i++) expect(list[i]![0]).toBeGreaterThan(list[i - 1]![0]);
  });

  it("matches its stated length and span", () => {
    expect(Math.max(...jet.nozzles.map((z) => z.x1))).toBe(jet.length);
    expect(Math.max(...jet.wing.map((p) => p[1])) * 2).toBe(jet.span);
    expect(jetTop(jet)).toBeGreaterThan(jetBottom(jet));
  });

  it("finds surface corners", () => {
    expect(quadAt(jet.wing, 0, 0)).toEqual(jet.wing[0]);
    expect(quadAt(jet.wing, 1, 1)).toEqual(jet.wing[2]);
  });

  it("builds a mirrored mesh inside its own bounds", () => {
    const faces = jetMesh(jet, 1);
    const pts = faces.flatMap((f) => f.pts);
    expect(pts.every((p) => p.every(Number.isFinite))).toBe(true);
    expect(pts.reduce((s, p) => s + p[1], 0) / pts.length).toBeCloseTo(0, 6);
    expect(Math.max(...pts.map((p) => p[0]))).toBeLessThanOrEqual(jet.length);
  });

  it("winds solid faces outwards", () => {
    for (const f of jetMesh(jet, 0).filter((q) => q.part === "body")) {
      const c = [1, 2].map((k) => f.pts.reduce((s, p) => s + p[k]!, 0) / f.pts.length);
      const nn = normal(f.pts.length > 3 ? [f.pts[0]!, f.pts[1]!, f.pts[2]!] : f.pts);
      if (Math.abs(c[0]!) > 50) expect(Math.sign(nn[1]) * Math.sign(c[0]!)).toBeGreaterThanOrEqual(0);
    }
  });
});
