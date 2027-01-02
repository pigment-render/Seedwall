import type { Generator, ParamSchema, Preset } from "./types";
import { pick, range } from "./shared/rng";
import { mix } from "./shared/color";
import { createNoise2D, fbm } from "./shared/noise";
import { esc, n, rect, svgDoc, unit } from "./shared/svg";
import { backgroundParams, type BackgroundParams } from "./shared/background";
import { JETS, JET_IDS, jetMesh, type Face, type JetId, type Piece, type Pt2, type Pt3 } from "./shared/jets";
import { freeRows } from "./shared/layout";
import { clearZonesMask, layoutText, textParams, type TextParams } from "./shared/text";

type P = TextParams & BackgroundParams & {
  bg: string;
  haze: string;
  cloud: string;
  sun: string;
  paint: string;
  glow: string;
  jet: string;
  shape: string;
  count: number;
  scale: number;
  heading: number;
  climb: number;
  bank: number;
  flame: number;
  trails: number;
  clouds: number;
  sunSize: number;
  stars: number;
  seed: number;
};

const params: ParamSchema<P> = {
  bg: { kind: "color", label: "Sky", default: "#1b2350", group: "Colours", role: "bg" },
  haze: { kind: "color", label: "Horizon", default: "#f0a6b0", group: "Colours", role: "accent" },
  cloud: { kind: "color", label: "Clouds", default: "#3b3768", group: "Colours", role: "bg" },
  sun: { kind: "color", label: "Sun", default: "#fff0dc", group: "Colours", role: "fg" },
  paint: { kind: "color", label: "Jets", default: "#56607a", group: "Colours", role: "fg" },
  glow: { kind: "color", label: "Afterburner glow", default: "#8fd8ff", group: "Colours", role: "accent" },
  jet: { kind: "select", label: "Jet", options: [{ value: "twin", label: "Twin-tail" }, { value: "delta", label: "Delta" }, { value: "stealth", label: "Stealth" }, { value: "mixed", label: "One of each" }], default: "twin", group: "Jets" },
  shape: { kind: "select", label: "Formation", options: [{ value: "vic", label: "V" }, { value: "echelon", label: "Echelon" }, { value: "diamond", label: "Diamond" }], default: "vic", group: "Jets" },
  count: { kind: "range", label: "How many", min: 1, max: 9, step: 1, default: 3, group: "Jets" },
  scale: { kind: "range", label: "Size", min: 0.4, max: 1.6, step: 0.05, default: 1, group: "Jets" },
  heading: { kind: "range", label: "Heading", min: -60, max: 70, step: 1, default: 32, group: "Jets", help: "Higher values fly away from you, negative values towards you." },
  climb: { kind: "range", label: "Climb", min: -20, max: 50, step: 1, default: 12, group: "Jets" },
  bank: { kind: "range", label: "Bank", min: -40, max: 80, step: 1, default: 38, group: "Jets", help: "How far the jets roll to show their wings." },
  flame: { kind: "range", label: "Afterburner", min: 0, max: 1, step: 0.05, default: 0.5, group: "Jets" },
  trails: { kind: "range", label: "Trails", min: 0, max: 1, step: 0.05, default: 0.55, group: "Sky" },
  clouds: { kind: "range", label: "Cloud height", min: 0, max: 1, step: 0.05, default: 0.5, group: "Sky" },
  sunSize: { kind: "range", label: "Sun size", min: 0, max: 30, step: 1, default: 11, group: "Sky" },
  stars: { kind: "range", label: "Stars", min: 0, max: 300, step: 10, default: 60, group: "Sky" },
  seed: { kind: "seed", label: "Seed", default: 5 },
  ...backgroundParams(),
  ...textParams({ "text.none": true, "text.line1": "Fly it together.", "text.line2": "", "text.color": "#ffffff", "text.position": "bottom-left", "text.font": "grotesk", "text.size": 4 }),
};

const presets: Preset<P>[] = [
  { id: "last-light", title: "Last light", params: {} },
  { id: "diamond-four", title: "Diamond four", params: { bg: "#0d2f4f", haze: "#9ed9dc", cloud: "#1d4a63", sun: "#f4fffa", paint: "#6c7f8c", glow: "#b6f3ff", jet: "delta", shape: "diamond", count: 4, heading: 24, climb: 20, bank: 52, stars: 0, seed: 14 } },
  { id: "above-the-weather", title: "Above the weather (light)", params: { bg: "#5fa8dc", haze: "#e4f3fb", cloud: "#b9d3e6", sun: "#ffffff", paint: "#5b6878", glow: "#ffffff", jet: "twin", shape: "echelon", count: 4, heading: 18, climb: 6, bank: 44, flame: 0, trails: 0.8, stars: 0, sunSize: 7, seed: 22, "text.color": "#12324d" } },
  { id: "ghost", title: "Ghost", params: { bg: "#000000", haze: "#2a2f4a", cloud: "#05060c", sun: "#dfe6ff", paint: "#3a4056", glow: "#a78bff", jet: "stealth", count: 1, heading: 36, climb: 16, bank: 32, flame: 0.8, trails: 0.25, stars: 180, sunSize: 9, seed: 9 } },
  { id: "flypast", title: "Flypast", params: { bg: "#3a1747", haze: "#ff8fa3", cloud: "#4f2358", sun: "#ffe3ea", paint: "#6a4a72", glow: "#ffd9f2", jet: "mixed", count: 7, heading: 28, climb: 14, bank: 48, trails: 0.9, stars: 30, sunSize: 16, seed: 31 } },
  { id: "coming-home", title: "Coming home", params: { bg: "#14343a", haze: "#e9d8a6", cloud: "#2c5a5c", sun: "#fff8df", paint: "#5d7472", glow: "#dff7ff", jet: "twin", shape: "vic", count: 5, heading: -32, climb: 4, bank: 30, flame: 0, trails: 0.5, stars: 0, sunSize: 13, seed: 44 } },
];

/** Places behind the leader, as (jet lengths back, jet lengths to the right). */
function slots(shape: string, count: number): Pt2[] {
  const back = 0.82, side = 0.74;
  if (shape === "echelon") return Array.from({ length: count }, (_, i) => [i * back, i * side]);
  if (shape === "diamond") {
    // Rows of 1, 2, 1 for four jets and 1, 2, 3, 2, 1 for nine; anything between fills from the front.
    const rows = count <= 4 ? [1, 2, 1] : [1, 2, 3, 2, 1];
    return rows.flatMap((w, r) => Array.from({ length: w }, (_, k): Pt2 => [r * back, (k - (w - 1) / 2) * 2 * side])).slice(0, count);
  }
  return Array.from({ length: count }, (_, i) => { const r = Math.ceil(i / 2); return [r * back, r * side * (i % 2 ? 1 : -1)]; });
}

interface Axes { f: Pt3; r: Pt3; u: Pt3 }

/** Forward, right and up of the jets on screen: X right, Y up, Z towards you. */
function axes(heading: number, climb: number, bank: number): Axes {
  const rad = Math.PI / 180;
  const h = heading * rad, c = climb * rad, b = bank * rad;
  const f: Pt3 = [Math.cos(h) * Math.cos(c), Math.sin(c), -Math.sin(h) * Math.cos(c)];
  const l: Pt3 = [-Math.sin(h), 0, -Math.cos(h)];
  const u: Pt3 = [f[1] * l[2] - f[2] * l[1], f[2] * l[0] - f[0] * l[2], f[0] * l[1] - f[1] * l[0]];
  const blend = (a: Pt3, p: number, d: Pt3, q: number): Pt3 => [a[0] * p + d[0] * q, a[1] * p + d[1] * q, a[2] * p + d[2] * q];
  return { f, r: blend(l, -Math.cos(b), u, -Math.sin(b)), u: blend(u, Math.cos(b), l, -Math.sin(b)) };
}

export const formation: Generator<P> = {
  id: "formation",
  name: "Formation",
  description: "Fighter jets in formation over a sea of clouds as the sun goes down, banking together with their trails running out behind them.",
  params,
  presets,
  trueBlack: { bg: ["bg", "cloud"] },
  render(p, size, rng) {
    const u = unit(size);
    const portrait = size.h > size.w;
    const text = layoutText(p, size, { padding: 0.8 });
    const noise = createNoise2D(rng);
    const horizon = size.h * (portrait ? 0.76 : 0.74) - p.clouds * 9 * u;
    const sunX = size.w * range(rng, 0.66, 0.84), sunR = p.sunSize * u;
    const sunY = horizon - sunR * range(rng, 0.25, 0.6);

    /* ---------- the jets ---------- */

    const ax = axes(p.heading, p.climb, p.bank);
    const turn = (v: Pt3): Pt3 => {
      // Mesh x runs backwards from the nose.
      const a = -v[0], b = v[1], c = v[2];
      return [ax.f[0] * a + ax.r[0] * b + ax.u[0] * c, ax.f[1] * a + ax.r[1] * b + ax.u[1] * c, ax.f[2] * a + ax.r[2] * b + ax.u[2] * c];
    };
    // Drawing order of the pieces, far to near, from which side, end and face of the jet we see.
    const wings: Piece[] = ax.r[2] > 0 ? ["left", "right"] : ["right", "left"];
    const fins: Piece[] = ax.r[2] > 0 ? ["finLeft", "finRight"] : ["finRight", "finLeft"];
    const above = ax.u[2] > 0, behind = ax.f[2] < 0;
    const middle: Piece[] = [...(behind ? [] : ["nozzle"] as const), ...(above ? ["core", "glass"] as const : ["glass", "core"] as const), ...(behind ? ["nozzle"] as const : [])];
    const stack: Piece[] = [...(above ? [] : fins), wings[0]!, ...middle, wings[1]!, ...(above ? fins : [])];
    const LEN = 17000;
    const meshes = new Map<JetId, Face[]>();
    const spin = Math.floor(rng() * JET_IDS.length);
    const jets = slots(p.shape, p.count).map(([back, right], i) => {
      const id: JetId = p.jet === "mixed" ? JET_IDS[(i + spin) % JET_IDS.length]! : ((p.jet in JETS ? p.jet : "twin") as JetId);
      if (!meshes.has(id)) meshes.set(id, jetMesh(JETS[id], p.flame).map((f) => ({ ...f, pts: f.pts.map((q) => turn([q[0] - JETS[id].length / 2, q[1], q[2]])) })));
      // Nobody holds station perfectly.
      const wob = (k: number) => (i ? range(rng, -k, k) * LEN : 0);
      const at = turn([back * LEN + wob(0.05), right * LEN + wob(0.04), wob(0.03)]);
      const near = 1 / (1 - at[2] / (LEN * 16));
      return { id, at, near, faces: meshes.get(id)! };
    });
    const flat = (j: (typeof jets)[number], v: Pt3): Pt2 => [(j.at[0] + v[0]) * j.near, -(j.at[1] + v[1]) * j.near];

    // Fit the whole flight into the sky that the quote and the clock leave free.
    let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
    for (const j of jets) for (const f of j.faces) for (const q of f.pts) {
      const [x, y] = flat(j, q);
      l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y);
    }
    const floor = horizon + 2 * u;
    const free = freeRows(floor, text.zones, size.w * 0.05, size.w * 0.95);
    const band = free.to - free.from > size.h * 0.2 ? free : { from: 0, to: floor };
    const bh = band.to - band.from;
    const grow = p.scale * (p.count === 1 ? 0.8 : 1);
    const s = Math.min((size.w * (portrait ? 0.86 : 0.66)) / (r - l), (bh * 0.78) / (b - t)) * grow;
    const ox = size.w * (portrait ? 0.5 : 0.48) - ((l + r) / 2) * s, oy = band.from + bh * 0.5 - ((t + b) / 2) * s;
    const screen = (j: (typeof jets)[number], v: Pt3): Pt2 => { const [x, y] = flat(j, v); return [ox + x * s, oy + y * s]; };

    // Light comes from the sun's side, a little above and in front so the near faces read.
    const light: Pt3 = [0.62, 0.66, 0.42];
    const dark = mix(mix(p.paint, p.cloud, 0.35), "#000000", 0.45), lit = mix(mix(p.paint, p.haze, 0.35), p.sun, 0.45);
    const tone = (k: number): string => { const q = Math.round(Math.max(0, Math.min(1, k)) * 14) / 14; return q < 0.5 ? mix(dark, p.paint, q * 2) : mix(p.paint, lit, q * 2 - 1); };

    const defs: string[] = [];
    const dir = Math.hypot(ax.f[0], ax.f[1]) || 1;
    // Straight back along the flight path, as seen on screen.
    const away: Pt2 = [-ax.f[0] / dir, ax.f[1] / dir];
    const side: Pt2 = [-away[1], away[0]];
    const reach = (size.w + size.h) * (0.25 + 0.75 * p.trails);

    const draw = (j: (typeof jets)[number], i: number): { trail: string; jet: string } => {
      const frame = JETS[j.id], k = s * j.near;
      const local = (x: number, y: number, z: number) => screen(j, turn([x - frame.length / 2, y, z]));
      const outlets = frame.nozzles.flatMap((z) => (z.y ? [1, -1] : [1]).map((m) => ({ p: local(z.x1, z.y * m, z.z), r: z.r1 * k })));

      let trail = "";
      if (p.trails > 0) {
        const o = local(frame.length, 0, 0);
        defs.push(`<linearGradient id="fm-t${i}" gradientUnits="userSpaceOnUse" x1="${n(o[0])}" y1="${n(o[1])}" x2="${n(o[0] + away[0] * reach)}" y2="${n(o[1] + away[1] * reach)}"><stop offset="0" stop-color="${esc(p.sun)}" stop-opacity="0"/><stop offset="0.06" stop-color="${esc(p.sun)}" stop-opacity="${n(0.3 + 0.45 * p.trails)}"/><stop offset="1" stop-color="${esc(mix(p.sun, p.haze, 0.6))}" stop-opacity="0"/></linearGradient>`);
        const d = outlets.map(({ p: q, r: w }) => {
          const e: Pt2 = [q[0] + away[0] * reach, q[1] + away[1] * reach], w0 = w * 0.45, w1 = w * 1.9;
          return `M${n(q[0] + side[0] * w0)} ${n(q[1] + side[1] * w0)}L${n(e[0] + side[0] * w1)} ${n(e[1] + side[1] * w1)}L${n(e[0] - side[0] * w1)} ${n(e[1] - side[1] * w1)}L${n(q[0] - side[0] * w0)} ${n(q[1] - side[1] * w0)}Z`;
        }).join("");
        trail = `<path d="${d}" fill="url(#fm-t${i})"/>`;
      }

      // Flames shrink as the jets turn to point straight at you or away.
      const burn = p.flame <= 0 ? "" : outlets.map(({ p: q, r: w }) => {
        const tongue = (len: number, wide: number, fill: string, o: number) => {
          const L = len * dir, m: Pt2 = [q[0] + away[0] * L * 0.4, q[1] + away[1] * L * 0.4], e: Pt2 = [q[0] + away[0] * L, q[1] + away[1] * L];
          const c = (pt: Pt2, v: number) => `${n(pt[0] + side[0] * v)} ${n(pt[1] + side[1] * v)}`;
          return `<path d="M${c(q, wide)}Q${c(m, wide * 1.1)} ${c(e, 0)}Q${c(m, -wide * 1.1)} ${c(q, -wide)}Z" fill="${esc(fill)}" fill-opacity="${o}"/>`;
        };
        const long = frame.length * k * (0.12 + 0.4 * p.flame);
        return `<circle cx="${n(q[0])}" cy="${n(q[1])}" r="${n(w * 4)}" fill="url(#fm-burn)"/>` + tongue(long, w * 0.9, p.glow, 0.5) + tongue(long * 0.6, w * 0.6, mix(p.glow, "#ffffff", 0.7), 0.85);
      }).join("");

      // Flat shading, far faces first. Neighbours in the same tone share one path.
      const shown = j.faces.flatMap((f) => {
        const [a, c, e] = [f.pts[0]!, f.pts[1]!, f.pts[2]!], g = f.pts[f.pts.length - 1]!;
        // The diagonals still give a normal when two corners meet at the nose.
        const v: Pt3 = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], w: Pt3 = [g[0] - c[0], g[1] - c[1], g[2] - c[2]];
        const nn: Pt3 = [v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0]];
        const len = Math.hypot(...nn);
        if (len < 1) return [];
        const flip = nn[2] < 0;
        if (flip && !f.sheet) return [];
        const m = (flip ? -1 : 1) / len;
        const dot = (nn[0] * light[0] + nn[1] * light[1] + nn[2] * light[2]) * m;
        const shade = 0.3 + 0.7 * dot;
        const fill = f.part === "flame" ? mix(p.glow, "#ffffff", 0.5) : f.part === "glass" ? mix(tone(shade * 0.5), p.haze, Math.max(0, dot) ** 4 * 0.6) : f.part === "nozzle" ? tone(shade * 0.45) : f.part === "flap" ? tone(shade - 0.09) : tone(shade);
        return [{ rank: stack.indexOf(f.piece), z: f.pts.reduce((q, pt) => q + pt[2], 0) / f.pts.length, pts: flip ? [...f.pts].reverse() : f.pts, fill }];
      }).sort((a, c) => a.rank - c.rank || a.z - c.z);
      let solid = "", d = "", fill = "";
      const flush = () => { if (d) solid += `<path d="${d}" fill="${esc(fill)}" stroke="${esc(fill)}"/>`; d = ""; };
      for (const f of shown) {
        if (f.fill !== fill) { flush(); fill = f.fill; }
        d += f.pts.map((q, x) => { const [a, c] = screen(j, q); return `${x ? "L" : "M"}${n(a)} ${n(c)}`; }).join("") + "Z";
      }
      flush();
      const hull = `<g stroke-width="${n(0.08 * u)}" stroke-linejoin="round">${solid}</g>`;
      return { trail, jet: behind ? hull + burn : burn + hull };
    };
    // Far jets first. A trail never covers a jet.
    const order = jets.map((j, i) => ({ j, i })).sort((a, c) => a.j.at[2] - c.j.at[2]).map(({ j, i }) => draw(j, i));

    /* ---------- the sky ---------- */

    const stars: string[] = [];
    for (let i = 0; i < p.stars; i++) {
      const y = rng() ** 1.5 * horizon * 0.8;
      stars.push(`<circle cx="${n(rng() * size.w)}" cy="${n(y)}" r="${n((0.06 + rng() ** 4 * 0.2) * u)}" fill-opacity="${n(range(rng, 0.25, 0.9) * (1 - y / horizon))}"/>`);
    }

    // High thin cloud, lit from below.
    const wisps = Array.from({ length: 9 }, () => {
      const y = horizon - range(rng, 0.06, 0.5) * horizon, w = range(rng, 22, 70) * u, x = rng() * size.w - w / 2, h = range(rng, 0.25, 0.9) * u;
      return `<path d="M${n(x)} ${n(y)}C${n(x + w * 0.3)} ${n(y - h * 1.6)} ${n(x + w * 0.7)} ${n(y - h)} ${n(x + w)} ${n(y - h * 0.4)}C${n(x + w * 0.7)} ${n(y + h * 0.5)} ${n(x + w * 0.3)} ${n(y + h * 0.3)} ${n(x)} ${n(y)}Z" fill-opacity="${n(range(rng, 0.1, 0.3))}"/>`;
    }).join("");

    // The cloud sea: banks of heaped puffs, each nearer, larger and darker than the last.
    // Whole tenths are plenty for clouds and keep the file small.
    const t1 = (v: number): string => String(Math.round(v * 10) / 10);
    const LAYERS = 7;
    const sea = Array.from({ length: LAYERS }, (_, k) => {
      const q = k / (LAYERS - 1);
      const base = horizon + (size.h - horizon) * q ** 1.5 * 0.92;
      const puff = (1.3 + q * 4.2) * u, rise = (1.6 + q * 15) * u * (0.35 + p.clouds);
      let d = `M${n(-puff * 2)} ${n(size.h + 2 * u)}V${n(base)}H${n(size.w + puff * 2)}V${n(size.h + 2 * u)}Z`;
      let high = base;
      for (let x = -puff; x < size.w + puff; x += puff * range(rng, 0.5, 1)) {
        // Broad swells with gaps between them, so the banks don't line up.
        const h = Math.max(0, fbm(noise, x / (48 * u * (0.45 + q)) + k * 9.7, k * 3.3, 3) * 1.9 + 0.22) * rise;
        for (let y = base; y >= base - h; y -= puff * 0.75) {
          const t = h > 0 ? (base - y) / h : 0;
          const rr = puff * (1 - 0.5 * t) * range(rng, 0.65, 1.15), px = x + range(rng, -0.5, 0.5) * puff;
          high = Math.min(high, y - rr);
          // A column under each puff, so no sky shows between them.
          if (y < base) d += `M${t1(px - rr * 0.8)} ${t1(y)}H${t1(px + rr * 0.8)}V${t1(base)}H${t1(px - rr * 0.8)}Z`;
          d += `M${t1(px - rr)} ${t1(y)}a${t1(rr)} ${t1(rr)} 0 1 1 ${t1(rr * 2)} 0a${t1(rr)} ${t1(rr)} 0 1 1 ${t1(-rr * 2)} 0Z`;
        }
      }
      const topC = mix(mix(p.haze, p.sun, 0.25), p.cloud, 0.05 + q * 0.5), lowC = mix(mix(p.haze, p.cloud, 0.4 + q * 0.6), p.bg, q * 0.3);
      defs.push(`<linearGradient id="fm-c${k}" gradientUnits="userSpaceOnUse" x1="0" y1="${n(high)}" x2="0" y2="${n(base + puff * 0.8)}"><stop offset="0" stop-color="${esc(topC)}"/><stop offset="1" stop-color="${esc(lowC)}"/></linearGradient>`);
      // A thin lit edge on the side that faces the sun.
      const off = (0.06 + q * 0.16) * u;
      return `<path d="${d}" fill="${esc(mix(topC, p.sun, 0.45 - q * 0.15))}" mask="url(#fm-zones)"/><path d="${d}" fill="url(#fm-c${k})" transform="translate(${n(-off)} ${n(off)})"/>`;
    }).join("");

    const stop = (o: number, c: string, a = 1) => `<stop offset="${n(o)}" stop-color="${esc(c)}"${a < 1 ? ` stop-opacity="${n(a)}"` : ""}/>`;
    const glowR = Math.max(size.w, size.h) * 0.55;
    defs.push(
      `<linearGradient id="fm-sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${n(horizon)}">${stop(0, p.bg)}${stop(0.5, mix(p.bg, p.haze, 0.3))}${stop(0.85, mix(p.bg, p.haze, 0.78))}${stop(1, p.haze)}</linearGradient>` +
      (p.flame > 0 ? `<radialGradient id="fm-burn">${stop(0, p.glow, 0.55)}${stop(0.4, p.glow, 0.18)}${stop(1, p.glow, 0)}</radialGradient>` : "") +
      `<radialGradient id="fm-glow" gradientUnits="userSpaceOnUse" cx="${n(sunX)}" cy="${n(sunY)}" r="${n(glowR)}">${stop(0, p.sun, 0.6)}${stop(0.25, mix(p.sun, p.haze, 0.5), 0.26)}${stop(1, p.haze, 0)}</radialGradient>` +
      clearZonesMask("fm-zones", size, text.zones),
    );

    const body =
      rect(0, 0, size.w, size.h, `fill="url(#fm-sky)"`) +
      `<g mask="url(#fm-zones)" fill="${esc(p.sun)}">${stars.join("")}</g>` +
      (p.sunSize > 0 ? rect(0, 0, size.w, size.h, `fill="url(#fm-glow)"`) + `<circle cx="${n(sunX)}" cy="${n(sunY)}" r="${n(sunR)}" fill="${esc(p.sun)}"/>` : "") +
      `<g fill="${esc(mix(p.haze, p.sun, 0.35))}">${wisps}</g>` +
      sea +
      `<g mask="url(#fm-zones)">${order.map((o) => o.trail).join("")}</g>` +
      order.map((o) => o.jet).join("") +
      text.svg;
    return svgDoc(size, defs.join(""), body);
  },
};
