import type { Generator, ParamSchema, Preset } from "./types";
import { range } from "./shared/rng";
import { hexToRgb, mix, rgbToHex } from "./shared/color";
import { esc, n, rect, smoothPath, svgDoc, unit } from "./shared/svg";
import { axes, slots, turner } from "./shared/flight";
import { paintJet } from "./shared/jetPaint";
import { JETS, JET_IDS, jetBottom, jetTop, type JetId, type Pt2, type Pt3 } from "./shared/jets";
import { freeRows } from "./shared/layout";
import { SKIES, skyHref, type SkyId } from "./shared/skies";
import { clearZonesMask, layoutText, textParams, type TextParams } from "./shared/text";

type P = TextParams & {
  sky: string;
  pan: number;
  dim: number;
  tint: string;
  tinted: number;
  jet: string;
  paint: string;
  shape: string;
  count: number;
  scale: number;
  across: number;
  up: number;
  left: boolean;
  heading: number;
  climb: number;
  bank: number;
  flame: number;
  glow: string;
  trails: number;
  vapour: number;
  haze: number;
  seed: number;
};

const params: ParamSchema<P> = {
  sky: { kind: "select", label: "Photo", options: (Object.keys(SKIES) as SkyId[]).map((id) => ({ value: id, label: `${SKIES[id].name} (${SKIES[id].author})` })), default: "rose-peak", group: "Sky" },
  pan: { kind: "range", label: "Pan", min: -1, max: 1, step: 0.05, default: 0, group: "Sky", help: "Slides the photo when it is larger than the screen." },
  dim: { kind: "range", label: "Darken", min: 0, max: 0.8, step: 0.05, default: 0, group: "Sky", help: "Darkens the whole picture so icons and widgets stand out." },
  tint: { kind: "color", label: "Tint", default: "#2b3f7a", group: "Sky", role: "bg" },
  tinted: { kind: "range", label: "Tint strength", min: 0, max: 1, step: 0.05, default: 0, group: "Sky", help: "Like a coloured filter on the lens. A deep blue turns day into night." },
  jet: { kind: "select", label: "Jet", options: [{ value: "twin", label: "Twin-tail" }, { value: "delta", label: "Delta" }, { value: "stealth", label: "Stealth" }, { value: "mixed", label: "One of each" }], default: "twin", group: "Jets" },
  paint: { kind: "color", label: "Paint", default: "#66717e", group: "Jets", role: "fg" },
  shape: { kind: "select", label: "Formation", options: [{ value: "vic", label: "V" }, { value: "echelon", label: "Echelon" }, { value: "diamond", label: "Diamond" }], default: "vic", group: "Jets" },
  count: { kind: "range", label: "How many", min: 1, max: 5, step: 1, default: 3, group: "Jets" },
  scale: { kind: "range", label: "Size", min: 0.3, max: 2, step: 0.05, default: 1, group: "Jets" },
  across: { kind: "range", label: "Move across", min: -50, max: 50, step: 1, default: 0, group: "Jets" },
  up: { kind: "range", label: "Move up", min: -50, max: 50, step: 1, default: 0, group: "Jets" },
  left: { kind: "toggle", label: "Fly left", default: false, group: "Jets" },
  heading: { kind: "range", label: "Heading", min: -60, max: 70, step: 1, default: -24, group: "Jets", help: "Higher values fly away from you, negative values towards you." },
  climb: { kind: "range", label: "Climb", min: -30, max: 60, step: 1, default: 14, group: "Jets" },
  bank: { kind: "range", label: "Bank", min: -60, max: 90, step: 1, default: 40, group: "Jets", help: "How far the jets roll to show their wings." },
  flame: { kind: "range", label: "Afterburner", min: 0, max: 1, step: 0.05, default: 0.4, group: "Engines and air" },
  glow: { kind: "color", label: "Flame", default: "#a9c8ff", group: "Engines and air", role: "accent" },
  trails: { kind: "range", label: "Trails", min: 0, max: 1, step: 0.05, default: 0.6, group: "Engines and air" },
  vapour: { kind: "range", label: "Wing vapour", min: 0, max: 1, step: 0.05, default: 0.35, group: "Engines and air", help: "The mist that forms over the wings in a hard turn." },
  haze: { kind: "range", label: "Distance haze", min: 0, max: 1, step: 0.05, default: 0.3, group: "Engines and air", help: "Fades the jets into the air between you and them." },
  seed: { kind: "seed", label: "Seed", default: 3 },
  ...textParams({ "text.none": true, "text.line1": "Above it all.", "text.line2": "", "text.color": "#ffffff", "text.position": "bottom-left", "text.font": "grotesk", "text.size": 4 }),
};

const presets: Preset<P>[] = [
  { id: "behind-the-summit", title: "Behind the summit", params: { across: 20, up: -4 } },
  { id: "over-the-andes", title: "Over the Andes", params: { sky: "andes", jet: "delta", paint: "#56616e", count: 2, shape: "echelon", heading: 24, climb: 8, bank: 62, flame: 0, trails: 0.35, vapour: 0.6, haze: 0.15, seed: 8 } },
  { id: "into-the-sun", title: "Into the sun", params: { sky: "sunbreak", jet: "twin", paint: "#565f6b", count: 3, shape: "vic", heading: 48, climb: 14, bank: 30, flame: 0.7, glow: "#ffd9b0", trails: 0.5, vapour: 0.2, haze: 0.25, seed: 12 } },
  { id: "blue-ghost", title: "Blue ghost", params: { sky: "blue-front", jet: "stealth", paint: "#3f4a5a", count: 1, heading: 26, climb: 22, bank: 48, flame: 0.8, glow: "#9fc4ff", trails: 0.3, vapour: 0.35, haze: 0, seed: 21 } },
  { id: "one-of-each", title: "One of each", params: { sky: "andes", jet: "mixed", paint: "#5a6572", count: 3, shape: "echelon", left: true, heading: 18, climb: 4, bank: 50, flame: 0.3, trails: 0.6, vapour: 0.3, haze: 0.2, seed: 30 } },
  { id: "night-crossing", title: "Night crossing (dark)", params: { sky: "blue-front", jet: "delta", paint: "#7c889a", count: 4, shape: "diamond", left: true, heading: 30, climb: 10, bank: 42, flame: 0.9, glow: "#b9a5ff", trails: 0.4, vapour: 0.1, tint: "#2f4488", tinted: 0.95, dim: 0.15, haze: 0.2, seed: 17 } },
];

/** A blur whose area reaches past the screen, so trails don't fade out at its edges. */
function blur(id: string, std: number, size: { w: number; h: number }): string {
  const m = Math.ceil(std * 3);
  return `<filter id="${id}" filterUnits="userSpaceOnUse" x="${-m}" y="${-m}" width="${size.w + 2 * m}" height="${size.h + 2 * m}"><feGaussianBlur stdDeviation="${n(std)}"/></filter>`;
}

/** Two colours laid over each other like ink, as a coloured filter would. */
function multiply(a: string, b: string): string {
  const x = hexToRgb(a), y = hexToRgb(b);
  return rgbToHex({ r: (x.r * y.r) / 255, g: (x.g * y.g) / 255, b: (x.b * y.b) / 255 });
}

export const highAltitude: Generator<P> = {
  id: "high-altitude",
  name: "High Altitude",
  description: "Fighter jets flying through photographs of real skies, lit by the sun in each picture, with soft vapour trails and peaks and clouds they can pass behind.",
  params,
  presets,
  render(p, size, rng) {
    const u = unit(size);
    const id = (p.sky in SKIES ? p.sky : "rose-peak") as SkyId, sky = SKIES[id];
    const text = layoutText(p, size, { padding: 0.8 });

    /* ---------- the photo, filling the screen ---------- */

    const k = Math.max(size.w / sky.w, size.h / sky.h), pw = sky.w * k, ph = sky.h * k;
    const spareX = pw - size.w, spareY = ph - size.h;
    const px = -Math.max(0, Math.min(spareX, sky.focus * pw - size.w / 2 + (p.pan * spareX) / 2));
    const py = -Math.max(0, Math.min(spareY, spareY * (0.5 + p.pan * 0.5)));
    const at = ([x, y]: Pt2): Pt2 => [px + x * pw, py + y * ph];
    const photo = `<image id="ha-photo" href="${skyHref(id, Math.max(size.w, size.h))}" x="${n(px)}" y="${n(py)}" width="${n(pw)}" height="${n(ph)}" preserveAspectRatio="none"/>`;

    /* ---------- the jets ---------- */

    const ax = axes(p.left ? 180 - p.heading : p.heading, p.climb, p.left ? -p.bank : p.bank), turn = turner(ax);
    const LEN = 17000;
    const spin = Math.floor(rng() * JET_IDS.length);
    const jets = slots(p.shape, p.count).map(([back, right], i) => {
      const jet: JetId = p.jet === "mixed" ? JET_IDS[(i + spin) % JET_IDS.length]! : ((p.jet in JETS ? p.jet : "twin") as JetId);
      const wob = (q: number) => (i ? range(rng, -q, q) * LEN : 0);
      const pos = turn([back * LEN * 1.05 + wob(0.08), (p.left ? -right : right) * LEN * 1.05 + wob(0.06), wob(0.05)]);
      // A long lens, but near jets are still clearly larger than far ones.
      return { j: JETS[jet], pos, near: 1 / (1 - pos[2] / (LEN * 7)) };
    });
    type Jet = (typeof jets)[number];
    const flat = (q: Jet, v: Pt3): Pt2 => [(q.pos[0] + v[0]) * q.near, -(q.pos[1] + v[1]) * q.near];

    // Fit the flight, corner to corner, into the free part of the sky.
    let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
    for (const q of jets) {
      const { length, span } = q.j, tail = q.j.fins[0]!.tip[1];
      const ends: Pt3[] = [[0, 0, 0], [length, 0, 0], [tail, 1500, jetTop(q.j)], [tail, -1500, jetTop(q.j)], [length * 0.5, 0, jetBottom(q.j)], [q.j.wing[2][0] + 900, span / 2, 0], [q.j.wing[2][0] + 900, -span / 2, 0]];
      for (const e of ends) { const [x, y] = flat(q, turn([e[0] - length / 2, e[1], e[2]])); l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
    }
    const portrait = size.h > size.w * 1.2;
    const floor = Math.max(size.h * 0.4, Math.min(size.h * 0.8, at([0, sky.floor])[1]));
    const free = freeRows(floor, text.zones, size.w * 0.05, size.w * 0.95);
    const band = free.to - free.from > size.h * 0.2 ? free : { from: 0, to: floor };
    const bh = band.to - band.from;
    const s = Math.min((size.w * (portrait ? 0.86 : p.count === 1 ? 0.5 : 0.62)) / (r - l), (bh * 0.8) / (b - t)) * p.scale;
    const ox = size.w * (0.5 + (p.across / 100) * (portrait ? 0.3 : 1)) - ((l + r) / 2) * s, oy = band.from + bh * 0.52 - (p.up / 100) * size.h - ((t + b) / 2) * s;
    const screen = (q: Jet, v: Pt3): Pt2 => { const [x, y] = flat(q, v); return [ox + x * s, oy + y * s]; };

    const dir = Math.hypot(ax.f[0], ax.f[1]) || 1;
    const away: Pt2 = [-ax.f[0] / dir, ax.f[1] / dir], side: Pt2 = [-away[1], away[0]];
    const off = (q: Pt2, a: number, c: number): Pt2 => [q[0] + away[0] * a + side[0] * c, q[1] + away[1] * a + side[1] * c];
    const xy = (q: Pt2): string => `${n(q[0])} ${n(q[1])}`;
    const depths = jets.map((q) => q.pos[2]), nearest = Math.max(...depths), deep = Math.max(LEN, nearest - Math.min(...depths));
    const behind = ax.f[2] < 0;
    const defs: string[] = [];
    const lens = mix("#ffffff", p.tint, p.tinted), seen = (c: string): string => (p.tinted > 0 ? multiply(c, lens) : c);
    const trailC = mix(seen(sky.trail), sky.trail, 0.25);

    const drawn = jets.map((q, i) => {
      const { j } = q, mm = s * q.near, mid = j.length / 2;
      const local = (x: number, y: number, z: number) => screen(q, turn([x - mid, y, z]));
      const outlets = j.nozzles.flatMap((z) => (z.y ? [1, -1] : [1]).map((m) => ({ c: local(z.x1, z.y * m, z.z), r: z.r1 * mm })));
      const fade = Math.min(0.85, p.haze * (0.22 + 0.75 * ((nearest - q.pos[2]) / deep)));

      // Trails start a little way behind the engines, billow as they age and drift apart.
      let trail = "";
      if (p.trails > 0) {
        const reach = (size.w + size.h) * (0.35 + 0.65 * p.trails), steps = 26;
        const start = local(j.length, 0, 0);
        const ribbon = (c: Pt2, w0: number, w1: number, rough: number): string => {
          const a: Pt2[] = [], z: Pt2[] = [];
          for (let m = 0; m <= steps; m++) {
            const f = m / steps, d = f ** 1.5 * reach, w = w0 + (w1 - w0) * f ** 0.7;
            a.push(off(c, d, w * (1 + range(rng, -rough, rough)))); z.push(off(c, d, -w * (1 + range(rng, -rough, rough))));
          }
          return `${smoothPath(a)}${smoothPath(z.reverse(), false)}Z`;
        };
        const stop = (o: number, a: number, c = trailC) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${n(a * (1 - fade * 0.6))}"/>`;
        const e = off(start, reach, 0), top = 0.35 + 0.6 * p.trails;
        const grad = (key: string, m: number) => `<linearGradient id="ha-${key}${i}" gradientUnits="userSpaceOnUse" x1="${n(start[0])}" y1="${n(start[1])}" x2="${n(e[0])}" y2="${n(e[1])}">${stop(0, 0)}${stop(0.025, 0)}${stop(0.09, top * m)}${stop(0.45, top * m * 0.75)}${stop(1, 0)}</linearGradient>`;
        defs.push(grad("t", 1), grad("w", 0.4));
        const wide = outlets.map((o) => ribbon(o.c, o.r * 0.9, o.r * 3.6, 0.5)).join(""), tight = outlets.map((o) => ribbon(o.c, o.r * 0.4, o.r * 1.35, 0.35)).join("");
        trail = `<path d="${wide}" fill="url(#ha-w${i})" filter="url(#ha-soft)"/><path d="${tight}" fill="url(#ha-t${i})" filter="url(#ha-fine)"/>`;
      }

      const burn = p.flame <= 0 ? "" : outlets.map((o) => {
        const long = j.length * mm * (0.1 + 0.34 * p.flame) * Math.max(0.35, dir);
        const tongue = (len: number, w: number): string => `M${xy(off(o.c, 0, w))}C${xy(off(o.c, len * 0.3, w * 1.12))} ${xy(off(o.c, len * 0.6, w * 0.6))} ${xy(off(o.c, len, 0))}C${xy(off(o.c, len * 0.6, -w * 0.6))} ${xy(off(o.c, len * 0.3, -w * 1.12))} ${xy(off(o.c, 0, -w))}Z`;
        const gems = Array.from({ length: 5 }, (_, m) => { const a = long * (0.1 + m * 0.13), w = o.r * 0.5 * (1 - m * 0.15), c = off(o.c, a, 0); return `<ellipse cx="${n(c[0])}" cy="${n(c[1])}" rx="${n(long * 0.045)}" ry="${n(w)}" transform="rotate(${n((Math.atan2(away[1], away[0]) * 180) / Math.PI)} ${xy(c)})" fill="#ffffff" fill-opacity="${n(0.75 - m * 0.13)}"/>`; }).join("");
        return `<circle cx="${n(o.c[0])}" cy="${n(o.c[1])}" r="${n(o.r * 5)}" fill="url(#ha-burn)"/>` +
          `<g filter="url(#ha-fine)"><path d="${tongue(long, o.r * 0.92)}" fill="${esc(p.glow)}" fill-opacity="0.55"/><path d="${tongue(long * 0.62, o.r * 0.6)}" fill="${esc(mix(p.glow, "#ffffff", 0.65))}" fill-opacity="0.85"/>${gems}</g>`;
      }).join("");

      // Mist over the wings: thick near the root, torn off behind the trailing edge.
      let mist = "";
      if (p.vapour > 0) {
        const w = j.wing, z = j.wingZ + (ax.u[2] > 0 ? 250 : -250);
        const puff = (m: 1 | -1, grow: number): string => {
          const q = [local(w[0][0] + 1500, w[0][1] * m, z), local(w[1][0] - 300, w[1][1] * 0.72 * m, z), local(w[2][0] + 1500 * grow, w[2][1] * 0.8 * m, z), local(w[3][0] + 2600 * grow, w[3][1] * 1.4 * m, z), local(w[3][0] + 1400 * grow, w[3][1] * 0.6 * m, z)];
          return smoothPath([...q, q[0]!]) + "Z";
        };
        mist = `<g fill="${trailC}" filter="url(#ha-mist${i})"><path d="${puff(1, 1)}${puff(-1, 1)}" fill-opacity="${n(p.vapour * 0.34)}"/><path d="${puff(1, 0.3)}${puff(-1, 0.3)}" fill-opacity="${n(p.vapour * 0.26)}"/></g>`;
        defs.push(blur(`ha-mist${i}`, j.length * mm * 0.02, size));
        const c0 = local(w[2][0], 0, 0), c1 = off(c0, j.length * mm * (0.4 + p.vapour * 0.8), 0);
        defs.push(`<linearGradient id="ha-v${i}" gradientUnits="userSpaceOnUse" x1="${n(c0[0])}" y1="${n(c0[1])}" x2="${n(c1[0])}" y2="${n(c1[1])}"><stop offset="0" stop-color="${trailC}" stop-opacity="${n(p.vapour * 0.9)}"/><stop offset="1" stop-color="${trailC}" stop-opacity="0"/></linearGradient>`);
        // Thin cords of vapour off the wingtips.
        const cord = [1, -1].map((m) => { const c = local(w[2][0], w[2][1] * m, j.wingZ - 120), L = j.length * mm * (0.4 + p.vapour * 0.8); return `M${xy(c)}L${xy(off(c, L, 0.012 * L))}L${xy(off(c, L, -0.012 * L))}Z`; }).join("");
        mist = `<path d="${cord}" fill="url(#ha-v${i})" filter="url(#ha-fine)"/>` + mist;
      }

      const body = paintJet(j, ax, (v) => screen(q, v), { light: sky.light, sun: seen(sky.sunColor), above: seen(sky.above), below: seen(sky.below), haze: seen(sky.haze), fade, filter: seen }, p.paint, j.length * mm);
      return { z: q.pos[2], trail, art: (behind ? "" : burn) + body + (behind ? burn : "") + mist };
    }).sort((a, c) => a.z - c.z);

    /* ---------- putting them in the picture ---------- */

    const sun = at(sky.sun), stop = (o: number, c: string, a: number) => `<stop offset="${o}" stop-color="${esc(c)}" stop-opacity="${n(a)}"/>`;
    const glareR = Math.max(pw, ph) * 0.42;
    defs.push(
      blur("ha-soft", 0.75 * u, size), blur("ha-fine", 0.16 * u, size),
      p.flame > 0 ? `<radialGradient id="ha-burn">${stop(0, p.glow, 0.6)}${stop(0.35, p.glow, 0.2)}${stop(1, p.glow, 0)}</radialGradient>` : "",
      sky.glare > 0 ? `<radialGradient id="ha-glare" gradientUnits="userSpaceOnUse" cx="${n(sun[0])}" cy="${n(sun[1])}" r="${n(glareR)}">${stop(0, seen(sky.sunColor), sky.glare)}${stop(0.3, seen(sky.sunColor), sky.glare * 0.35)}${stop(1, seen(sky.sunColor), 0)}</radialGradient>` : "",
      clearZonesMask("ha-zones", size, text.zones),
    );

    const all = `width="${size.w}" height="${size.h}"`;
    // The filter goes over the photo only. Jets are painted in filtered light, so flames still burn bright.
    const filtered = p.tinted > 0 ? `<rect ${all} fill="${esc(lens)}" style="mix-blend-mode:multiply"/>` : "";

    // The peak and the nearest cloud are laid back over the jets, so they fly behind them.
    let front = "";
    if (sky.front || sky.cloud) {
      const y0 = sky.cloud ? at([0, sky.cloud[0]])[1] : 0, y1 = sky.cloud ? at([0, sky.cloud[1]])[1] : 0;
      defs.push(
        `<linearGradient id="ha-rise" gradientUnits="userSpaceOnUse" x1="0" y1="${n(y0)}" x2="0" y2="${n(y1)}">${stop(0, "#ffffff", 0)}${stop(1, "#ffffff", 1)}</linearGradient>` +
        blur("ha-edge", Math.max(0.3, 0.07 * u), size) +
        `<mask id="ha-front" maskUnits="userSpaceOnUse" x="0" y="0" width="${size.w}" height="${size.h}">` +
        (sky.front ? `<path d="${sky.front.map((q, i) => `${i ? "L" : "M"}${xy(at(q))}`).join("")}Z" fill="#fff" filter="url(#ha-edge)"/>` : "") +
        (sky.cloud ? rect(0, y0, size.w, Math.max(0, size.h - y0), `fill="url(#ha-rise)"`) : "") +
        `</mask>`,
      );
      front = `<g mask="url(#ha-front)"><use href="#ha-photo"/>${filtered}</g>`;
    }

    const body =
      rect(0, 0, size.w, size.h, `fill="${sky.haze}"`) +
      photo + filtered +
      `<g mask="url(#ha-zones)">${drawn.map((d) => d.trail).join("")}</g>` +
      drawn.map((d) => d.art).join("") +
      front +
      (sky.glare > 0 ? `<rect ${all} fill="url(#ha-glare)"/>` : "") +
      (p.dim > 0 ? `<rect ${all} fill="#000000" fill-opacity="${n(p.dim)}"/>` : "") +
      text.svg;
    return svgDoc(size, defs.join(""), body);
  },
};
