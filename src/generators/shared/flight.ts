import type { Piece, Pt2, Pt3 } from "./jets";

/** Places behind the leader, as (jet lengths back, jet lengths to the right). */
export function slots(shape: string, count: number): Pt2[] {
  const back = 0.82, side = 0.74;
  if (shape === "echelon") return Array.from({ length: count }, (_, i) => [i * back, i * side]);
  if (shape === "diamond") {
    // Rows of 1, 2, 1 for four jets and 1, 2, 3, 2, 1 for nine; anything between fills from the front.
    const rows = count <= 4 ? [1, 2, 1] : [1, 2, 3, 2, 1];
    return rows.flatMap((w, r) => Array.from({ length: w }, (_, k): Pt2 => [r * back, (k - (w - 1) / 2) * 2 * side])).slice(0, count);
  }
  return Array.from({ length: count }, (_, i) => { const r = Math.ceil(i / 2); return [r * back, r * side * (i % 2 ? 1 : -1)]; });
}

export interface Axes { f: Pt3; r: Pt3; u: Pt3 }

/** Forward, right and up of the jets on screen: X right, Y up, Z towards you. */
export function axes(heading: number, climb: number, bank: number): Axes {
  const rad = Math.PI / 180;
  const h = heading * rad, c = climb * rad, b = bank * rad;
  const f: Pt3 = [Math.cos(h) * Math.cos(c), Math.sin(c), -Math.sin(h) * Math.cos(c)];
  const l: Pt3 = [-Math.sin(h), 0, -Math.cos(h)];
  const u: Pt3 = [f[1] * l[2] - f[2] * l[1], f[2] * l[0] - f[0] * l[2], f[0] * l[1] - f[1] * l[0]];
  const blend = (a: Pt3, p: number, d: Pt3, q: number): Pt3 => [a[0] * p + d[0] * q, a[1] * p + d[1] * q, a[2] * p + d[2] * q];
  return { f, r: blend(l, -Math.cos(b), u, -Math.sin(b)), u: blend(u, Math.cos(b), l, -Math.sin(b)) };
}

/** Jet coordinates (x back from the nose, y right, z up) to screen directions. */
export const turner = (ax: Axes) => (v: Pt3): Pt3 => {
  const a = -v[0], b = v[1], c = v[2];
  return [ax.f[0] * a + ax.r[0] * b + ax.u[0] * c, ax.f[1] * a + ax.r[1] * b + ax.u[1] * c, ax.f[2] * a + ax.r[2] * b + ax.u[2] * c];
};

/** Drawing order of the pieces, far to near, from which side, end and face of the jet we see. */
export function pieceOrder(ax: Axes): Piece[] {
  const near = ax.r[2] > 0;
  const wings: Piece[] = near ? ["left", "right"] : ["right", "left"];
  const fins: Piece[] = near ? ["finLeft", "finRight"] : ["finRight", "finLeft"];
  const above = ax.u[2] > 0, behind = ax.f[2] < 0;
  const middle: Piece[] = [...(behind ? [] : ["nozzle"] as const), ...(above ? ["core", "glass"] as const : ["glass", "core"] as const), ...(behind ? ["nozzle"] as const : [])];
  return [...(above ? [] : fins), wings[0]!, ...middle, wings[1]!, ...(above ? fins : [])];
}
