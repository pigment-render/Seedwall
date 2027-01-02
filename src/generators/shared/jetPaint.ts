import { mix } from "./color";
import { n } from "./svg";
import { quadAt, type Airframe, type Pt2, type Pt3, type Quad, type Station } from "./jets";
import { turner, type Axes } from "./flight";

/** The light a jet is painted in. */
export interface Scene {
  light: Pt3;
  sun: string;
  above: string;
  below: string;
  /** Distance haze, already as an amount for this jet. */
  haze: string;
  fade: number;
  /** Colour filter over the whole scene, applied to every painted surface. */
  filter: (c: string) => string;
}

interface Patch { pts: Pt3[]; normal: Pt3; z: number; albedo: string; gloss: number }

const dot = (a: Pt3, b: Pt3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unitV = (v: Pt3): Pt3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a: Pt3, b: Pt3): Pt3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (v: number): number => Math.max(0, Math.min(1, v));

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
 * Paints one jet as curved, lit surfaces with panel lines, intakes, glass and missiles.
 * `toScreen` takes a point already turned to screen directions, in millimetres.
 */
export function paintJet(j: Airframe, ax: Axes, toScreen: (v: Pt3) => Pt2, scene: Scene, paint: string, px: number): string {
  const turn = turner(ax), mid = j.length / 2;
  const put = (v: Pt3): Pt3 => turn([v[0] - mid, v[1], v[2]]);
  const light = unitV(scene.light), half = unitV([light[0], light[1], light[2] + 1]);
  // Fewer, larger patches on small jets: nobody can see the difference and the file stays small.
  const fine = px > 700 ? 3 : px > 260 ? 2 : 1;
  const paintLow = mix(paint, "#ffffff", 0.14), dark = mix(paint, "#000000", 0.72);

  const shade = (normal: Pt3, raw: string, gloss: number): string => {
    const albedo = scene.filter(raw);
    const d = dot(normal, light);
    // Sky from above, bounce from below, then the sun, then a thin bright edge where light wraps round.
    const ambient = mix(scene.below, scene.above, clamp(0.5 + normal[1] * 0.5));
    const edge = (1 - Math.abs(normal[2])) ** 3 * clamp(0.35 + normal[0] * light[0] + normal[1] * light[1]);
    let c = mix(mix(albedo, "#05080d", 0.76), mix(albedo, ambient, 0.3), 0.3 + 0.28 * clamp(0.5 + normal[1] * 0.5));
    c = mix(c, mix(albedo, scene.sun, 0.3), clamp(d) ** 1.25 * 0.9);
    c = mix(c, scene.sun, clamp(clamp(dot(normal, half)) ** 40 * gloss * 0.6 + edge * 0.42));
    return mix(c, scene.haze, scene.fade);
  };

  const flush = (list: Patch[]): string => {
    let out = "", d = "", fill = "";
    const close = () => { if (d) out += `<path d="${d}" fill="${fill}" stroke="${fill}"/>`; d = ""; };
    for (const q of list) {
      // Round each channel to even steps so that neighbours can share a path.
      const c = shade(q.normal, q.albedo, q.gloss).replace(/[0-9a-f]{2}/g, (v) => Math.min(255, Math.round(Number.parseInt(v, 16) / 3) * 3).toString(16).padStart(2, "0"));
      if (c !== fill) { close(); fill = c; }
      d += q.pts.map((v, i) => { const [x, y] = toScreen(v); return `${i ? "L" : "M"}${n(x)} ${n(y)}`; }).join("") + "Z";
    }
    close();
    return out;
  };

  /** A closed tube through cross-sections. Only the half facing you is kept. */
  const tube = (rings: Pt3[][], albedo: (i: number, k: number) => string, gloss: number): string => {
    const out: Patch[] = [];
    const r = rings.map((q) => q.map(put));
    for (let i = 0; i + 1 < r.length; i++) for (let k = 0; k < r[i]!.length; k++) {
      const m = (k + 1) % r[i]!.length;
      const pts = [r[i]![k]!, r[i]![m]!, r[i + 1]![m]!, r[i + 1]![k]!];
      const c = cross([pts[2]![0] - pts[0]![0], pts[2]![1] - pts[0]![1], pts[2]![2] - pts[0]![2]], [pts[3]![0] - pts[1]![0], pts[3]![1] - pts[1]![1], pts[3]![2] - pts[1]![2]]);
      if (c[2] <= 0) continue;
      out.push({ pts, normal: unitV(c), z: (pts[0]![2] + pts[1]![2] + pts[2]![2] + pts[3]![2]) / 4, albedo: albedo(i, k), gloss });
    }
    return flush(out.sort((a, b) => a.z - b.z));
  };

  const SEG = j.faceted ? 0 : 8 * (fine + 1);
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

  const body = dense(j.body, fine + 2, j.faceted);
  const skin = (x: number): number => {
    const i = body.findIndex((b) => b[0] > x);
    if (i < 1) return 0;
    const a = body[i - 1]!, b = body[i]!;
    return (a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])) * 0.96;
  };
  const line = (pts: Pt3[], o: number, w = 1): string => `<path d="${pts.map((v, i) => { const [x, y] = toScreen(put(v)); return `${i ? "L" : "M"}${n(x)} ${n(y)}`; }).join("")}" fill="none" stroke="${mix(dark, scene.haze, scene.fade)}" stroke-opacity="${n(o)}" stroke-width="${n(Math.max(0.35, px * 0.0011) * w)}"/>`;

  /** A wing, tail or fin: thin, but shaded as if it had an aerofoil's curve. */
  const surface = (at: (s: number, c: number) => Pt3, ns: number, nc: number, albedo: string): { svg: string; front: boolean } => {
    const g = Array.from({ length: ns + 1 }, (_, i) => Array.from({ length: nc + 1 }, (_, k) => put(at(i / ns, k / nc))));
    const a = g[0]![0]!, b = g[ns]![0]!, c = g[ns]![nc]!, e = g[0]![nc]!;
    let nn = unitV(cross([c[0] - a[0], c[1] - a[1], c[2] - a[2]], [e[0] - b[0], e[1] - b[1], e[2] - b[2]]));
    const front = nn[2] > 0;
    if (!front) nn = [-nn[0], -nn[1], -nn[2]];
    const list: Patch[] = [];
    for (let i = 0; i < ns; i++) for (let k = 0; k < nc; k++) {
      const cc = (k + 0.5) / nc, bend = cc < 0.12 ? 0.5 : (0.42 - cc) * 0.34;
      const normal = unitV([nn[0] + ax.f[0] * bend, nn[1] + ax.f[1] * bend, nn[2] + ax.f[2] * bend]);
      const pts = [g[i]![k]!, g[i + 1]![k]!, g[i + 1]![k + 1]!, g[i]![k + 1]!];
      list.push({ pts: front ? pts : [...pts].reverse(), normal, z: 0, albedo: cc < 0.06 ? mix(albedo, "#ffffff", 0.16) : albedo, gloss: 0.15 });
    }
    return { svg: flush(list), front };
  };

  const missile = (x0: number, y: number, z: number, len: number): string => {
    const r = 85, k = 8;
    const at = (x: number, q: number): Pt3[] => Array.from({ length: k }, (_, i) => { const a = (i / k) * Math.PI * 2; return [x, y + Math.cos(a) * q, z + Math.sin(a) * q]; });
    const fin = (x: number, l: number, s: number) => [0.25, 0.75].map((t) => {
      const a = t * Math.PI, c = Math.cos(a) * s, v = Math.sin(a) * s;
      return surface((q, w) => [x + l * w + (q === 0 || q === 1 ? l * 0.35 * (1 - w) : 0), y + c * (q * 2 - 1), z + v * (q * 2 - 1)], 2, 1, "#d9dde2").svg;
    }).join("");
    return fin(x0 + len - 420, 380, 290) + fin(x0 + 620, 240, 210) + tube([at(x0, 8), at(x0 + 140, r * 0.7), at(x0 + 330, r), at(x0 + len, r)], (i) => (i < 2 ? "#5b626c" : "#e4e7ea"), 0.5);
  };

  const wings = (side: 1 | -1): string => {
    const flat = (q: Quad, z: number, rise: number) => (s: number, c: number): Pt3 => { const [x, y] = quadAt(q, s, c); return [x, Math.max(y, skin(x)) * side, z + rise * s]; };
    const canard = j.tail[0][0] < j.wing[0][0];
    const wing = flat(j.wing, j.wingZ, -120), tail = flat(j.tail, j.tailZ, canard ? 120 : -60);
    const lower = ax.u[2] < 0, tone = lower ? paintLow : paint;
    const root = quadAt(j.wing, 0.5, 0);
    const store = j.faceted ? "" : missile(root[0] - 500, root[1] * side, j.wingZ - 400, 3300);
    const tip = j.faceted ? "" : missile(j.wing[1][0] - 800, (j.wing[2][1] + 70) * side, j.wingZ - 120, 3000);
    let strake = "";
    if (j.strake) {
      const s = j.strake.slice(0, -1);
      strake = surface((a, c) => { const q = Math.min(s.length - 1.001, c * (s.length - 1)), i = Math.floor(q), t = q - i, x = s[i]![0] + (s[i + 1]![0] - s[i]![0]) * t, y = s[i]![1] + (s[i + 1]![1] - s[i]![1]) * t; return [x, (skin(x) + (Math.max(y, skin(x)) - skin(x)) * a) * side, j.wingZ]; }, 2, 6, tone).svg;
    }
    const panel =
      line([wing(0.08, 0.77), wing(0.5, 0.77)], 0.6, 1.3) + line([wing(0.54, 0.77), wing(0.9, 0.77)], 0.6, 1.3) +
      [0.08, 0.5, 0.54, 0.9].map((s) => line([wing(s, 0.77), wing(s, 1)], 0.5)).join("") + line([wing(0.05, 0.1), wing(0.96, 0.1)], 0.35) +
      [0.22, 0.38, 0.66, 0.8].map((s) => line([wing(s, 0.1), wing(s, 0.77)], 0.2)).join("") + line([wing(0.04, 0.42), wing(0.92, 0.42)], 0.18);
    const main = surface(wing, 6 * fine, 5 * fine, tone).svg + panel;
    const small = surface(tail, 3 * fine, 3 * fine, tone).svg + line([tail(0.1, 0.62), tail(0.92, 0.62)], 0.35);
    return lower ? small + strake + main + store + tip : store + small + strake + main + tip;
  };

  /** The intake trunk beside the fuselage, with a dark mouth. */
  const intake = (side: 1 | -1): string => {
    const [a, b, c, e] = j.intake.side as readonly [Pt2, Pt2, Pt2, Pt2], out = Math.max(...j.intake.top.map((q) => q[1]));
    const steps = 4 * fine;
    const rings = Array.from({ length: steps + 1 }, (_, i): Pt3[] => {
      const t = i / steps, xt = a[0] + (e[0] - a[0]) * t, xb = b[0] + (c[0] - b[0]) * t, zt = a[1] + (e[1] - a[1]) * t, zb = b[1] + (c[1] - b[1]) * t;
      // The trunk sinks back into the fuselage towards its end.
      const y1 = out - (out - skin(e[0]) * 0.93) * t ** 2, y0 = skin(a[0]) * 0.6, r = 0.18;
      const loop: Pt3[] = [[xb, y0, zb], [xb, y0 + (y1 - y0) * (1 - r), zb], [xb, y1, zb + (zt - zb) * r], [xt, y1, zt - (zt - zb) * r], [xt, y0 + (y1 - y0) * (1 - r), zt], [xt, y0, zt]];
      return side > 0 ? loop : loop.map(([x, y, z]): Pt3 => [x, -y, z]).reverse();
    });
    const mouth = rings[0]!.map(put), m = cross([mouth[2]![0] - mouth[0]![0], mouth[2]![1] - mouth[0]![1], mouth[2]![2] - mouth[0]![2]], [mouth[4]![0] - mouth[0]![0], mouth[4]![1] - mouth[0]![1], mouth[4]![2] - mouth[0]![2]]);
    const open = m[2] < 0 ? `<path d="${mouth.map((v, i) => { const [x, y] = toScreen(v); return `${i ? "L" : "M"}${n(x)} ${n(y)}`; }).join("")}Z" fill="${mix("#0b0e13", scene.haze, scene.fade)}"/>` : "";
    return tube(rings, () => paint, 0.3) + open + line(rings[0]!, 0.7, 1.6);
  };

  const fin = (side: 1 | -1): string => j.fins.filter((f) => f.y !== 0 || side > 0).map((f) => {
    const at = (s: number, c: number): Pt3 => { const x0 = f.root[0] + (f.tip[0] - f.root[0]) * s, x1 = f.root[1] + (f.tip[1] - f.root[1]) * s; return [x0 + (x1 - x0) * c, (f.y + f.lean * s) * side, f.z - 90 + (f.height + 90) * s]; };
    return surface(at, 5 * fine, 4 * fine, paint).svg + line([at(0.14, 0.7), at(0.88, 0.7)], 0.55, 1.2) + line([at(0.14, 0.7), at(0.14, 1)], 0.45) + line([at(0.88, 0), at(0.88, 1)], 0.4);
  }).join("");

  const fuselage = (): string => {
    const nose = j.canopy[0]![0] * 0.5;
    // A dark radome, and a lighter belly.
    const albedo = (i: number, k: number): string => {
      const x = body[i]![0], count = j.faceted ? 8 : SEG, low = j.faceted ? k === 0 || k >= 6 : k < count * 0.16 || k > count * 0.84;
      return x < nose ? mix(paint, "#20262f", 0.45) : low ? paintLow : paint;
    };
    let out = tube(body.map(ring), albedo, 0.5);
    // Panel joints follow the curve of the body on the side you can see.
    const from = nose, to = j.body[j.body.length - 1]![0] - 150, count = 9;
    for (let i = 0; i <= count; i++) {
      const x = from + ((to - from) * i) / count, k = Math.max(1, body.findIndex((b) => b[0] >= x)), b = body[k]!, a = body[k - 1]!, t = (x - a[0]) / (b[0] - a[0] || 1);
      const q = ring([x, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]), c = put([x, 0, (a[2] + a[3]) / 2]);
      const seen = q.map((v) => put(v)[2] > c[2] + 20);
      const start = seen.findIndex((v, m) => v && !seen[(m + q.length - 1) % q.length]);
      if (start < 0) continue;
      const arc: Pt3[] = [];
      for (let m = 0; m < q.length && seen[(start + m) % q.length]; m++) arc.push(q[(start + m) % q.length]!);
      if (arc.length > 1) out += line(arc, i === 0 ? 0.45 : 0.22);
    }
    return out;
  };

  const canopy = (): string => {
    const st = dense(j.canopy, fine + 1, false), k = 8 * (fine + 1);
    const rings = st.map(([x, h, b, t]): Pt3[] => Array.from({ length: k }, (_, i) => { const a = ((i + 0.5) / k) * Math.PI * 2 - Math.PI / 2; return [x, Math.cos(a) * h, (b - 120) + Math.max(-0.2, Math.sin(a)) * (t - b + 120)]; }));
    const glass = mix("#10161f", scene.above, 0.22);
    const hoop = (x: number): string => {
      const i = Math.max(1, st.findIndex((q) => q[0] >= x)), q = st[i]!;
      const arc = Array.from({ length: 13 }, (_, m): Pt3 => { const a = (m / 12) * Math.PI; return [q[0], Math.cos(a) * q[1], q[2] - 120 + Math.sin(a) * (q[3] - q[2] + 120)]; }).filter((v) => { const s = put(v), c = put([q[0], 0, q[2] - 120]); return s[2] > c[2] - 40; });
      return arc.length > 1 ? line(arc, 0.9, 3) : "";
    };
    return tube(rings, () => glass, 1.5) + hoop(j.canopy[2]![0] - 150) + hoop(j.canopy[4]![0]);
  };

  const nozzles = (): string => {
    const order = (ax.r[2] > 0 ? [-1, 1] : [1, -1]) as (1 | -1)[];
    return j.nozzles.map((z) => (z.y ? order : [1]).map((side) => {
      const k = 10 + 6 * fine, sq = j.faceted ? 0.6 : 1;
      const at = (x: number, r: number): Pt3[] => Array.from({ length: k }, (_, i) => { const a = (i / k) * Math.PI * 2; return [x, z.y * side + Math.cos(a) * r, z.z + Math.sin(a) * r * sq]; });
      const len = z.x1 - z.x0;
      // Petals alternate slightly in tone. The metal is scorched towards the lip.
      const shell = tube([at(z.x0 - 200, z.r0), at(z.x0 + len * 0.3, z.r0), at(z.x0 + len * 0.7, (z.r0 + z.r1) / 2 + 20), at(z.x1, z.r1)], (i, m) => mix(mix("#4c4a4d", "#25262b", i / 3), "#000000", m % 2 ? 0.14 : 0), 0.9);
      const lip = ax.f[2] < 0 ? `<path d="${at(z.x1, z.r1 * 0.9).map((v, i) => { const [x, y] = toScreen(put(v)); return `${i ? "L" : "M"}${n(x)} ${n(y)}`; }).join("")}Z" fill="#0c0c10"/>` : "";
      return shell + lip;
    }).join("")).join("");
  };

  const right = ax.r[2] > 0, near: 1 | -1 = right ? 1 : -1, far: 1 | -1 = right ? -1 : 1;
  const above = ax.u[2] > 0, behind = ax.f[2] < 0;
  const core = (above ? fuselage() + canopy() : canopy() + fuselage());
  const middle = behind ? core + nozzles() : nozzles() + core;
  const side = (s: 1 | -1) => (above ? intake(s) + wings(s) : wings(s) + intake(s));
  return `<g stroke-width="${n(Math.max(0.7, px * 0.0014))}" stroke-linejoin="round" stroke-linecap="round">${above ? "" : fin(far) + fin(near)}${side(far)}${middle}${side(near)}${above ? fin(far) + fin(near) : ""}</g>`;
}
