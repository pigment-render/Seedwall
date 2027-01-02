import type { Generator, ParamSchema, Preset } from "./types";
import { range } from "./shared/rng";
import { hexToRgb, mix, rgbToHex } from "./shared/color";
import { esc, n, rect, smoothPath, svgDoc, unit } from "./shared/svg";
import { axes, slots, turner } from "./shared/flight";
import { inkJet } from "./shared/jetLines";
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
  ink: string;
  accent: string;
  weight: number;
  body: number;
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
  trails: number;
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
  ink: { kind: "color", label: "Line", default: "#ffffff", group: "Drawing", role: "fg" },
  accent: { kind: "color", label: "Flame and trail", default: "#ffffff", group: "Drawing", role: "accent" },
  weight: { kind: "range", label: "Line weight", min: 0.4, max: 2.5, step: 0.1, default: 1, group: "Drawing" },
  body: { kind: "range", label: "Body tint", min: 0, max: 0.4, step: 0.02, default: 0.1, group: "Drawing", help: "How much of the line colour fills the jet. At zero only the sky shows inside it." },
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
  trails: { kind: "range", label: "Trails", min: 0, max: 1, step: 0.05, default: 0.6, group: "Engines and air" },
  haze: { kind: "range", label: "Distance haze", min: 0, max: 1, step: 0.05, default: 0.3, group: "Engines and air", help: "Fades the jets into the air between you and them." },
  seed: { kind: "seed", label: "Seed", default: 3 },
  ...textParams({ "text.line1": "Above it all.", "text.line2": "", "text.color": "#ffffff", "text.position": "bottom-left", "text.font": "grotesk", "text.size": 7 }),
};

const presets: Preset<P>[] = [
  { id: "behind-the-summit", title: "Behind the summit", params: { across: 20, up: -4, tint: "#7d6f9c", tinted: 0.7, "text.line1": "Above it all." } },
  { id: "over-the-andes", title: "Over the Andes", params: { sky: "andes", jet: "delta", tint: "#3c6fb0", tinted: 0.75, count: 2, shape: "echelon", heading: 24, climb: 8, bank: 62, flame: 0.3, trails: 0.5, haze: 0.15, seed: 8, "text.line1": "Thin air,", "text.line2": "clear head." } },
  { id: "into-the-sun", title: "Into the sun", params: { sky: "sunbreak", jet: "twin", ink: "#1a2233", accent: "#1a2233", count: 3, shape: "vic", heading: 48, climb: 14, bank: 30, flame: 0.7, trails: 0.5, haze: 0.25, seed: 12, "text.line1": "Chase the light.", "text.color": "#ffffff" } },
  { id: "blue-ghost", title: "Blue ghost", params: { sky: "blue-front", jet: "stealth", tint: "#7fa9dc", tinted: 0.5, across: -4, count: 1, heading: 26, climb: 22, bank: 48, flame: 0.8, trails: 0.4, haze: 0, seed: 21, "text.line1": "Seen by no one." } },
  { id: "one-of-each", title: "One of each", params: { sky: "andes", jet: "mixed", ink: "#12304f", accent: "#12304f", count: 3, shape: "echelon", left: true, heading: 18, climb: 4, bank: 50, flame: 0.3, trails: 0.6, haze: 0.2, seed: 30, "text.line1": "Different wings.", "text.line2": "Same sky." } },
  { id: "night-crossing", title: "Night crossing (dark)", params: { sky: "blue-front", jet: "delta", ink: "#dfe8ff", accent: "#9fc4ff", count: 4, shape: "diamond", left: true, heading: 30, climb: 10, bank: 42, flame: 0.9, trails: 0.5, tint: "#2f4488", tinted: 0.95, dim: 0.15, haze: 0.2, seed: 17, "text.line1": "Fly through it." } },
];

/** Two colours laid over each other like ink, as a coloured filter would. */
function multiply(a: string, b: string): string {
  const x = hexToRgb(a), y = hexToRgb(b);
  return rgbToHex({ r: (x.r * y.r) / 255, g: (x.g * y.g) / 255, b: (x.b * y.b) / 255 });
}

export const highAltitude: Generator<P> = {
  id: "high-altitude",
  name: "High Altitude",
  description: "Fighter jets in clean outline over photographs of real skies, with a few words set large below them and peaks and clouds they can pass behind.",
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
    const photo = `<image href="${skyHref(id, Math.max(size.w, size.h))}" x="${n(px)}" y="${n(py)}" width="${n(pw)}" height="${n(ph)}" preserveAspectRatio="none"/>`;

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
    const line = Math.max(0.6, 0.2 * u * p.weight), accent = esc(p.accent);

    const drawn = jets.map((q, i) => {
      const { j } = q, mm = s * q.near, mid = j.length / 2;
      const local = (x: number, y: number, z: number) => screen(q, turn([x - mid, y, z]));
      const outlets = j.nozzles.flatMap((z) => (z.y ? [1, -1] : [1]).map((m) => ({ c: local(z.x1, z.y * m, z.z), r: z.r1 * mm })));
      const level = 1 - Math.min(0.7, p.haze * 0.75 * ((nearest - q.pos[2]) / deep)), w = line * Math.sqrt(q.near);
      const long = p.flame <= 0 ? 0 : j.length * mm * (0.1 + 0.34 * p.flame) * Math.max(0.35, dir);

      // Two fine lines behind each engine, drifting apart as they fade into the sky.
      let trail = "";
      if (p.trails > 0) {
        const reach = (size.w + size.h) * (0.2 + 0.6 * p.trails), start = local(j.length, 0, 0), e = off(start, reach, 0), from = long * 1.15 + j.length * mm * 0.06;
        const stop = (o: number, a: number) => `<stop offset="${o}" stop-color="${accent}" stop-opacity="${n(a * level)}"/>`;
        defs.push(`<linearGradient id="ha-t${i}" gradientUnits="userSpaceOnUse" x1="${n(start[0])}" y1="${n(start[1])}" x2="${n(e[0])}" y2="${n(e[1])}">${stop(0, 0.9)}${stop(0.4, 0.45)}${stop(1, 0)}</linearGradient>`);
        const d = outlets.flatMap((o) => [1, -1].map((m) => `M${xy(off(o.c, from, m * o.r * 0.45))}L${xy(off(o.c, reach, m * o.r * 1.5))}`)).join("");
        trail = `<path d="${d}" stroke="url(#ha-t${i})" stroke-width="${n(w * 0.7)}"/>`;
      }

      // The flame is an outline too: a tongue, a shorter one inside it, and shock diamonds.
      const burn = !long ? "" : outlets.map((o) => {
        const tongue = (len: number, r: number): string => `M${xy(off(o.c, 0, r))}C${xy(off(o.c, len * 0.3, r * 1.12))} ${xy(off(o.c, len * 0.6, r * 0.6))} ${xy(off(o.c, len, 0))}C${xy(off(o.c, len * 0.6, -r * 0.6))} ${xy(off(o.c, len * 0.3, -r * 1.12))} ${xy(off(o.c, 0, -r))}`;
        const gems = Array.from({ length: 4 }, (_, m) => { const a = long * (0.1 + m * 0.14), h = o.r * 0.42 * (1 - m * 0.18), g = long * 0.055; return `M${xy(off(o.c, a - g, 0))}L${xy(off(o.c, a, h))}L${xy(off(o.c, a + g, 0))}L${xy(off(o.c, a, -h))}Z`; }).join("");
        return `<path d="${tongue(long, o.r * 0.92)}" fill="${accent}" fill-opacity="${n(0.14 * level)}" stroke="${accent}" stroke-opacity="${n(level)}" stroke-width="${n(w * 0.8)}"/><path d="${gems}" fill="${accent}" fill-opacity="${n(0.5 * level)}" stroke="none"/>`;
      }).join("");

      return { z: q.pos[2], trail, burn, lines: inkJet(j, ax, (v) => screen(q, v), { width: w, level, body: p.body }) };
    }).sort((a, c) => a.z - c.z);

    /* ---------- putting them in the picture ---------- */

    const sun = at(sky.sun), stop = (o: number, c: string, a: number) => `<stop offset="${o}" stop-color="${esc(c)}" stop-opacity="${n(a)}"/>`;
    const glareR = Math.max(pw, ph) * 0.42;
    // The drawing is cut away where the peak and the nearest cloud are, so the jets fly behind them. This is
    // part of each mask because resvg misplaces a mask inside another one.
    const y0 = sky.cloud ? at([0, sky.cloud[0]])[1] : 0;
    const hidden = (sky.front ? `<path d="${sky.front.map((q, i) => `${i ? "L" : "M"}${xy(at(q))}`).join("")}Z" fill="#000"/>` : "") + (sky.cloud ? rect(0, y0, size.w, Math.max(0, size.h - y0), `fill="url(#ha-rise)"`) : "");
    defs.push(
      hidden && sky.cloud ? `<linearGradient id="ha-rise" gradientUnits="userSpaceOnUse" x1="0" y1="${n(y0)}" x2="0" y2="${n(at([0, sky.cloud[1]])[1])}">${stop(0, "#000000", 0)}${stop(1, "#000000", 1)}</linearGradient>` : "",
      // Lines are light and skins dark, so nearer parts hide what is behind them and the photo is never painted over.
      `<mask id="ha-ink" maskUnits="userSpaceOnUse" x="0" y="0" width="${size.w}" height="${size.h}"><g stroke-linejoin="round" stroke-linecap="round">${drawn.map((d) => d.lines).join("")}</g>${hidden}</mask>`,
      sky.glare > 0 ? `<radialGradient id="ha-glare" gradientUnits="userSpaceOnUse" cx="${n(sun[0])}" cy="${n(sun[1])}" r="${n(glareR)}">${stop(0, seen(sky.sunColor), sky.glare)}${stop(0.3, seen(sky.sunColor), sky.glare * 0.35)}${stop(1, seen(sky.sunColor), 0)}</radialGradient>` : "",
      clearZonesMask("ha-zones", size, text.zones).replace("</mask>", `${hidden}</mask>`),
    );

    const all = `width="${size.w}" height="${size.h}"`;
    // The filter goes over the photo only, so the drawing keeps its colours.
    const filtered = p.tinted > 0 ? `<rect ${all} fill="${esc(lens)}" style="mix-blend-mode:multiply"/>` : "";

    // A photo can be bright or dark behind the words, so they get a soft pool of shade (or light, for dark text).
    const ink = hexToRgb(p["text.color"]), pool = ink.r * 0.3 + ink.g * 0.59 + ink.b * 0.11 > 128 ? "#050a14" : "#ffffff";
    if (text.quote) defs.push(`<radialGradient id="ha-pool">${stop(0, pool, 0.6)}${stop(0.5, pool, 0.42)}${stop(1, pool, 0)}</radialGradient>`);
    const backing = text.quote ? text.zones.map((z) => `<ellipse cx="${n(z.x + z.w / 2)}" cy="${n(z.y + z.h / 2)}" rx="${n(z.w * 0.95)}" ry="${n(z.h * 1.25)}" fill="url(#ha-pool)"/>`).join("") : "";

    const body =
      rect(0, 0, size.w, size.h, `fill="${sky.haze}"`) +
      photo + filtered +
      (sky.glare > 0 ? `<rect ${all} fill="url(#ha-glare)"/>` : "") +
      `<g fill="none" stroke-linecap="round" stroke-linejoin="round" mask="url(#ha-zones)">${drawn.map((d) => d.trail + d.burn).join("")}</g>` +
      `<rect ${all} fill="${esc(p.ink)}" mask="url(#ha-ink)"/>` +
      (p.dim > 0 ? `<rect ${all} fill="#000000" fill-opacity="${n(p.dim)}"/>` : "") +
      backing + text.svg;
    return svgDoc(size, defs.join(""), body);
  },
};
