import { n } from "./svg";
import { quadAt, type Airframe, type Pt2, type Pt3, type Quad, type Station } from "./jets";
import { turner, type Axes } from "./flight";

/** How a jet is inked. `level` (0 to 1) is how strong its lines are, `body` how much of the ink fills its skin. */
export interface Pen { width: number; level: number; body: number }

const cross = (a: Pt3, b: Pt3): Pt3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a: Pt3, b: Pt3): Pt3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** Extra slices between stations: a smooth curve on rounded jets, straight on faceted ones. */
function dense(st: readonly Station[], per: number, faceted: boolean): Station[] {
  const out: Station[] = [];
  const at = (i: number): Station => st[Math.max(0, Math.min(st.length - 1, i))]!;
  for (let i = 0; i + 1 < st.length; i++)
    for (let k = 0; k < per; k++) {
      const t = k / per, [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      const ease = (c: 0 | 1 | 2 | 3): number => {
        if (faceted || c === 0) return p1[c] + (p2[c] - p1[c]) * t;
        // A curve through the stations that takes their uneven spacing into account.
        const d = p2[0] - p1[0], m1 = ((p2[c] - p0[c]) / (p2[0] - p0[0] || 1)) * d, m2 = ((p3[c] - p1[c]) / (p3[0] - p1[0] || 1)) * d;
        const t2 = t * t, t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * p1[c] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * p2[c] + (t3 - t2) * m2;
      };
      out.push([ease(0), Math.max(0, ease(1)), ease(2), ease(3)]);
    }
  out.push(st[st.length - 1]!);
  return out;
}

/**
 * Draws one jet as an outline, in perspective, for use inside a luminance mask: lines are light and
 * skin is nearly black, so every piece hides the lines behind it while the photo still shows through.
 * `toScreen` takes a point already turned to screen directions, in millimetres.
 */
export function inkJet(j: Airframe, ax: Axes, toScreen: (v: Pt3) => Pt2, pen: Pen): string {
  const turn = turner(ax), mid = j.length / 2;
  const put = (v: Pt3): Pt3 => turn([v[0] - mid, v[1], v[2]]);
  // Masks read linear RGB in some renderers and sRGB in others; white with an opacity means the same in both.
  const skin = `fill="#000"`, glaze = pen.body > 0 ? `fill="#fff" fill-opacity="${n(pen.body * pen.level)}"` : "";
  const ink = (w: number, o = 1) => `stroke="#fff" stroke-opacity="${n(Math.min(1, o * pen.level))}" stroke-width="${n(pen.width * w)}"`;
  const path = (pts: readonly Pt3[], close = false): string => pts.map((v, i) => { const [x, y] = toScreen(v); return `${i ? "L" : "M"}${n(x)} ${n(y)}`; }).join("") + (close ? "Z" : "");

  /** A solid piece: its outline, then the skin that covers whatever is behind it. */
  const piece = (d: string, w = 1, shade = 1): string =>
    d && `<path d="${d}" fill="none" ${ink(w * 2)}/><path d="${d}" ${skin}/>${glaze && `<path d="${d}" ${glaze.replace(/opacity="[^"]+"/, `opacity="${n(Math.min(1, pen.body * shade) * pen.level)}"`)}/>`}`;
  const line = (pts: readonly Pt3[], o: number, w = 0.6): string => `<path d="${path(pts.map(put))}" fill="none" ${ink(w, o)}/>`;

  /** A closed tube through cross-sections. Only the half facing you is drawn, as one shape with one outline. */
  const tube = (rings: readonly Pt3[][], w = 1, shade = 1): string => {
    const r = rings.map((q) => q.map(put));
    let d = "";
    for (let i = 0; i + 1 < r.length; i++) for (let k = 0; k < r[i]!.length; k++) {
      const m = (k + 1) % r[i]!.length, pts = [r[i]![k]!, r[i]![m]!, r[i + 1]![m]!, r[i + 1]![k]!];
      if (cross(sub(pts[2]!, pts[0]!), sub(pts[3]!, pts[1]!))[2] > 0) d += path(pts, true);
    }
    return piece(d, w, shade);
  };

  const SEG = 24;
  const ring = ([x, h, b, t]: Station): Pt3[] => {
    const c = (b + t) / 2, v = (t - b) / 2;
    if (j.faceted) {
      const r: Pt3[] = [[x, h * 0.5, b], [x, h, c - v * 0.1], [x, h * 0.62, c + v * 0.66], [x, h * 0.3, t]];
      return [...r, ...[...r].reverse().map(([a, y, z]): Pt3 => [a, -y, z])];
    }
    // Slightly squared off, like a real fuselage.
    const sq = (w: number) => Math.sign(w) * Math.abs(w) ** 0.86;
    return Array.from({ length: SEG }, (_, i) => { const a = ((i + 0.5) / SEG) * Math.PI * 2 - Math.PI / 2; return [x, sq(Math.cos(a)) * h, c + sq(Math.sin(a)) * v]; });
  };

  const body = dense(j.body, 4, j.faceted);
  const side = (x: number): number => {
    const i = body.findIndex((b) => b[0] > x);
    if (i < 1) return 0;
    const a = body[i - 1]!, b = body[i]!;
    return (a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])) * 0.96;
  };

  /** A wing, tail or fin: a flat sheet given by s (root to tip) and c (leading to trailing edge). */
  const sheet = (at: (s: number, c: number) => Pt3, w = 1): string => {
    const edge: Pt3[] = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];
    for (let i = 5; i > 0; i--) edge.push(at(0, i / 6));
    return piece(path(edge.map(put), true), w);
  };

  const missile = (x0: number, y: number, z: number, len: number): string => {
    const r = 85, k = 8;
    const at = (x: number, q: number): Pt3[] => Array.from({ length: k }, (_, i) => { const a = (i / k) * Math.PI * 2; return [x, y + Math.cos(a) * q, z + Math.sin(a) * q]; });
    const fin = (x: number, l: number, s: number) => [0.25, 0.75].map((t) => {
      const c = Math.cos(t * Math.PI) * s, v = Math.sin(t * Math.PI) * s;
      return piece(path([[x + l * 0.35, y - c, z - v], [x + l, y - c, z - v], [x + l, y + c, z + v], [x + l * 0.35, y + c, z + v]].map((q) => put(q as unknown as Pt3)), true), 0.6);
    }).join("");
    return fin(x0 + len - 420, 380, 290) + fin(x0 + 620, 240, 210) + tube([at(x0, 8), at(x0 + 140, r * 0.7), at(x0 + 330, r), at(x0 + len, r)], 0.6);
  };

  const wings = (m: 1 | -1): string => {
    const flat = (q: Quad, z: number, rise: number) => (s: number, c: number): Pt3 => { const [x, y] = quadAt(q, s, c); return [x, Math.max(y, side(x)) * m, z + rise * s]; };
    const canard = j.tail[0][0] < j.wing[0][0], lower = ax.u[2] < 0;
    const wing = flat(j.wing, j.wingZ, -120), tail = flat(j.tail, j.tailZ, canard ? 120 : -60);
    const root = quadAt(j.wing, 0.5, 0);
    const store = j.faceted ? "" : missile(root[0] - 500, root[1] * m, j.wingZ - 400, 3300);
    const tip = j.faceted ? "" : missile(j.wing[1][0] - 800, (j.wing[2][1] + 70) * m, j.wingZ - 120, 3000);
    const strake = !j.strake ? "" : piece(path([...j.strake.slice(0, -1).map(([x, y]): Pt3 => [x, Math.max(y, side(x)) * m, j.wingZ]), ...[...j.strake.slice(0, -1)].reverse().map(([x]): Pt3 => [x, side(x) * m, j.wingZ])].map(put), true));
    const panel =
      line([wing(0.08, 0.77), wing(0.5, 0.77)], 0.9) + line([wing(0.54, 0.77), wing(0.9, 0.77)], 0.9) +
      [0.08, 0.5, 0.54, 0.9].map((s) => line([wing(s, 0.77), wing(s, 1)], 0.8)).join("") + line([wing(0.05, 0.1), wing(0.96, 0.1)], 0.6, 0.45) +
      [0.22, 0.38, 0.66, 0.8].map((s) => line([wing(s, 0.1), wing(s, 0.77)], 0.4, 0.45)).join("") + line([wing(0.04, 0.42), wing(0.92, 0.42)], 0.4, 0.45);
    const main = sheet(wing) + panel, small = sheet(tail) + line([tail(0.1, 0.62), tail(0.92, 0.62)], 0.7);
    return lower ? small + strake + main + store + tip : store + small + strake + main + tip;
  };

  /** The intake trunk beside the fuselage and its open mouth. */
  const intake = (m: 1 | -1): string => {
    const [a, b, c, e] = j.intake.side as readonly [Pt2, Pt2, Pt2, Pt2], out = Math.max(...j.intake.top.map((q) => q[1])), steps = 8;
    const rings = Array.from({ length: steps + 1 }, (_, i): Pt3[] => {
      const t = i / steps, xt = a[0] + (e[0] - a[0]) * t, xb = b[0] + (c[0] - b[0]) * t, zt = a[1] + (e[1] - a[1]) * t, zb = b[1] + (c[1] - b[1]) * t;
      // The trunk sinks back into the fuselage towards its end.
      const y1 = out - (out - side(e[0]) * 0.93) * t ** 2, y0 = side(a[0]) * 0.6, r = 0.18;
      const loop: Pt3[] = [[xb, y0, zb], [xb, y0 + (y1 - y0) * (1 - r), zb], [xb, y1, zb + (zt - zb) * r], [xt, y1, zt - (zt - zb) * r], [xt, y0 + (y1 - y0) * (1 - r), zt], [xt, y0, zt]];
      return m > 0 ? loop : loop.map(([x, y, z]): Pt3 => [x, -y, z]).reverse();
    });
    const mouth = rings[0]!.map(put), open = cross(sub(mouth[2]!, mouth[0]!), sub(mouth[4]!, mouth[0]!))[2] < 0;
    return tube(rings, 0.8) + (open ? piece(path(mouth, true), 0.8, 3) : "");
  };

  const fin = (m: 1 | -1): string => j.fins.filter((f) => f.y !== 0 || m > 0).map((f) => {
    const at = (s: number, c: number): Pt3 => { const x0 = f.root[0] + (f.tip[0] - f.root[0]) * s, x1 = f.root[1] + (f.tip[1] - f.root[1]) * s; return [x0 + (x1 - x0) * c, (f.y + f.lean * s) * m, f.z - 90 + (f.height + 90) * s]; };
    return sheet(at) + line([at(0.14, 0.7), at(0.88, 0.7)], 0.8) + line([at(0.14, 0.7), at(0.14, 1)], 0.7) + line([at(0.88, 0), at(0.88, 1)], 0.6);
  }).join("");

  const fuselage = (): string => {
    let out = tube(body.map(ring), 1.15);
    // Panel joints follow the curve of the body on the side you can see.
    const from = j.canopy[0]![0] * 0.5, to = j.body[j.body.length - 1]![0] - 150, count = 9;
    for (let i = 0; i <= count; i++) {
      const x = from + ((to - from) * i) / count, k = Math.max(1, body.findIndex((b) => b[0] >= x)), b = body[k]!, a = body[k - 1]!, t = (x - a[0]) / (b[0] - a[0] || 1);
      const q = ring([x, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]), c = put([x, 0, (a[2] + a[3]) / 2]);
      const seen = q.map((v) => put(v)[2] > c[2] + 20), start = seen.findIndex((v, m) => v && !seen[(m + q.length - 1) % q.length]);
      if (start < 0) continue;
      const arc: Pt3[] = [];
      for (let m = 0; m < q.length && seen[(start + m) % q.length]; m++) arc.push(q[(start + m) % q.length]!);
      if (arc.length > 1) out += line(arc, i === 0 ? 0.9 : 0.5, i === 0 ? 0.6 : 0.45);
    }
    return out;
  };

  const canopy = (): string => {
    const st = dense(j.canopy, 3, false), k = 24;
    const rings = st.map(([x, h, b, t]): Pt3[] => Array.from({ length: k }, (_, i) => { const a = ((i + 0.5) / k) * Math.PI * 2 - Math.PI / 2; return [x, Math.cos(a) * h, (b - 120) + Math.max(-0.2, Math.sin(a)) * (t - b + 120)]; }));
    const hoop = (x: number): string => {
      const q = st[Math.max(1, st.findIndex((v) => v[0] >= x))]!, c = put([q[0], 0, q[2] - 120]);
      const arc = Array.from({ length: 13 }, (_, m): Pt3 => { const a = (m / 12) * Math.PI; return [q[0], Math.cos(a) * q[1], q[2] - 120 + Math.sin(a) * (q[3] - q[2] + 120)]; }).filter((v) => put(v)[2] > c[2] - 40);
      return arc.length > 1 ? line(arc, 0.9, 0.9) : "";
    };
    return tube(rings, 0.9, 3) + hoop(j.canopy[2]![0] - 150) + hoop(j.canopy[4]![0]);
  };

  const nozzles = (): string => {
    const order = (ax.r[2] > 0 ? [-1, 1] : [1, -1]) as (1 | -1)[];
    return j.nozzles.map((z) => (z.y ? order : [1]).map((m) => {
      const k = 20, flat = j.faceted ? 0.6 : 1, len = z.x1 - z.x0;
      const at = (x: number, r: number): Pt3[] => Array.from({ length: k }, (_, i) => { const a = (i / k) * Math.PI * 2; return [x, z.y * m + Math.cos(a) * r, z.z + Math.sin(a) * r * flat]; });
      const hip = at(z.x0 + len * 0.3, z.r0), lip = at(z.x1, z.r1), c = put([z.x0 + len * 0.3, z.y * m, z.z]);
      const petals = hip.flatMap((v, i) => (i % 2 === 0 && put(v)[2] > c[2] ? [line([v, lip[i]!], 0.6, 0.45)] : [])).join("");
      return tube([at(z.x0 - 200, z.r0), hip, at(z.x0 + len * 0.7, (z.r0 + z.r1) / 2 + 20), lip]) + petals + (ax.f[2] < 0 ? "" : piece(path(lip.map(put), true), 0.9, 3));
    }).join("")).join("");
  };

  const near: 1 | -1 = ax.r[2] > 0 ? 1 : -1, far: 1 | -1 = near > 0 ? -1 : 1;
  // `away`: the jet flies away from you, so its engines are the nearest part.
  const above = ax.u[2] > 0, away = ax.f[2] < 0;
  const core = above ? fuselage() + canopy() : canopy() + fuselage();
  const half = (m: 1 | -1) => (above ? intake(m) + wings(m) : wings(m) + intake(m));
  return (above ? "" : fin(far) + fin(near)) + half(far) + (away ? core + nozzles() : nozzles() + core) + half(near) + (above ? fin(far) + fin(near) : "");
}
