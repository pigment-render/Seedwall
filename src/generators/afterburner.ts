import type { Generator, ParamSchema, Preset } from "./types";
import { pick, range } from "./shared/rng";
import { esc, n, rect, smoothPath, svgDoc, unit } from "./shared/svg";
import { mix } from "./shared/color";
import { backgroundParams, type BackgroundParams } from "./shared/background";
import { JETS, jetBottom, jetTop, mix2, quadAt, type Airframe, type Fin, type JetId, type Pt2, type Quad } from "./shared/jets";
import { freeRows } from "./shared/layout";
import { clearZonesMask, fontStack, layoutText, textParams, type TextParams } from "./shared/text";

type P = TextParams & BackgroundParams & {
  bg: string;
  ink: string;
  accent: string;
  jet: string;
  view: string;
  flame: number;
  stores: boolean;
  scale: number;
  tilt: number;
  weight: number;
  tint: number;
  backdrop: string;
  dims: boolean;
  seed: number;
};

const params: ParamSchema<P> = {
  bg: { kind: "color", label: "Background", default: "#0c1016", group: "Colours", role: "bg" },
  ink: { kind: "color", label: "Lines", default: "#e4e9f0", group: "Colours", role: "fg" },
  accent: { kind: "color", label: "Accent", default: "#4cc9ff", group: "Colours", role: "accent" },
  jet: { kind: "select", label: "Jet", options: [{ value: "twin", label: "Twin-tail" }, { value: "delta", label: "Delta" }, { value: "stealth", label: "Stealth" }], default: "twin", group: "Jet" },
  view: { kind: "select", label: "View", options: [{ value: "both", label: "Top and side" }, { value: "side", label: "Side" }, { value: "top", label: "Top" }], default: "both", group: "Jet" },
  flame: { kind: "range", label: "Afterburner", min: 0, max: 1, step: 0.05, default: 0.6, group: "Jet", help: "Length of the exhaust flame. Zero turns it off." },
  stores: { kind: "toggle", label: "Missiles", default: true, group: "Jet", help: "The stealth jet carries nothing outside, so this does not change it." },
  scale: { kind: "range", label: "Size", min: 0.5, max: 2, step: 0.05, default: 1, group: "Jet" },
  tilt: { kind: "range", label: "Tilt", min: -60, max: 60, step: 1, default: 0, group: "Jet", help: "Turns a single view. Top and side together stay level." },
  weight: { kind: "range", label: "Line weight", min: 0.4, max: 2.5, step: 0.1, default: 1, group: "Jet" },
  tint: { kind: "range", label: "Body tint", min: 0, max: 0.3, step: 0.01, default: 0.06, group: "Jet", help: "How much of the line colour shades the airframe." },
  backdrop: { kind: "select", label: "Backdrop", options: [{ value: "none", label: "Plain" }, { value: "grid", label: "Drafting grid" }, { value: "flow", label: "Wind tunnel" }], default: "none", group: "Drawing" },
  dims: { kind: "toggle", label: "Dimensions", default: false, group: "Drawing" },
  seed: { kind: "seed", label: "Seed", default: 12 },
  ...backgroundParams(),
  ...textParams({ "text.none": true, "text.line1": "Higher, then faster.", "text.line2": "", "text.color": "#e4e9f0", "text.position": "bottom-left", "text.font": "grotesk", "text.size": 4 }),
};

const presets: Preset<P>[] = [
  { id: "night-sortie", title: "Night sortie", params: {} },
  { id: "wind-tunnel", title: "Wind tunnel", params: { bg: "#071a1f", ink: "#cfeef0", accent: "#35e0c2", jet: "delta", view: "top", backdrop: "flow", flame: 0, seed: 4, "text.color": "#cfeef0", "text.position": "top-left" } },
  { id: "works-drawing", title: "Works drawing (light)", params: { bg: "#f3f0e8", ink: "#22303c", accent: "#c8323c", jet: "delta", backdrop: "grid", dims: true, flame: 0, tint: 0.04, seed: 19, "text.color": "#22303c" } },
  { id: "blueprint", title: "Blueprint", params: { bg: "#12397a", ink: "#dce9ff", accent: "#ffe08a", jet: "stealth", backdrop: "grid", dims: true, flame: 0, seed: 7, "text.color": "#ffffff" } },
  { id: "overhead", title: "Overhead", params: { bg: "#000000", ink: "#f4f4f4", accent: "#a78bff", jet: "stealth", view: "top", tilt: 28, scale: 1.1, flame: 0.8, tint: 0.08, seed: 23 } },
  { id: "desert", title: "Desert (light)", params: { bg: "#d9c7a3", ink: "#3b2f22", accent: "#8f2f2a", view: "side", tilt: 12, tint: 0.1, flame: 0.7, seed: 31, "text.color": "#3b2f22", "text.position": "top-left" } },
];

/** What the seed decides: small differences between one jet and the next of its type. */
interface Spec { sweep: number; lean: number; frames: number; ribs: number; petals: number; rounds: number; flap: number; stripe: number }

const specFrom = (rng: () => number): Spec => ({
  sweep: Math.round(range(rng, -260, 320)),
  lean: range(rng, 0.8, 1.15),
  frames: pick(rng, [5, 6, 7, 8]),
  ribs: pick(rng, [3, 4, 5]),
  petals: pick(rng, [7, 9, 11]),
  rounds: pick(rng, [1, 2]),
  flap: range(rng, 0.72, 0.8),
  stripe: range(rng, 0.66, 0.86),
});

const xy = (p: Pt2): string => `${n(p[0])} ${n(p[1])}`;
const poly = (pts: readonly Pt2[], close = true): string => pts.map((p, i) => `${i ? "L" : "M"}${xy(p)}`).join("") + (close ? "Z" : "");
const mirror = (pts: readonly Pt2[]): Pt2[] => pts.map(([x, y]) => [x, -y]);
/** An outline through points: curved on rounded jets, straight on faceted ones. */
const trace = (pts: readonly Pt2[], faceted: boolean, move = true): string =>
  faceted ? pts.map((p, i) => `${i || !move ? "L" : "M"}${xy(p)}`).join("") : smoothPath(pts, move);
/** A closed shape from one edge out and another edge back. */
const shape = (out: readonly Pt2[], back: readonly Pt2[], faceted: boolean): string => trace(out, faceted) + trace([...back].reverse(), faceted, false) + "Z";

/** Value of a station column at x. */
function level(list: readonly (readonly number[])[], col: number, x: number): number {
  const i = list.findIndex((s) => s[0]! > x);
  if (i < 0) return list[list.length - 1]![col]!;
  if (i === 0) return list[0]![col]!;
  const a = list[i - 1]!, b = list[i]!;
  return a[col]! + ((b[col]! - a[col]!) * (x - a[0]!)) / (b[0]! - a[0]!);
}

interface Pens {
  /** A filled panel with a full-weight outline. */
  panel(d: string): string;
  /** The same in a darker fill: openings and glass. */
  dark(d: string): string;
  detail(d: string): string;
  accent(d: string): string;
}

/** A missile lying along x with its nose at x0. */
function missile(x0: number, y: number, len: number, pens: Pens): string {
  const r = 75, x1 = x0 + len;
  return (
    pens.panel(`M${n(x1 - 420)} ${n(y - 280)}L${n(x1 - 40)} ${n(y - 280)}L${n(x1)} ${n(y)}L${n(x1 - 40)} ${n(y + 280)}L${n(x1 - 420)} ${n(y + 280)}L${n(x1 - 640)} ${n(y)}Z`) +
    pens.panel(`M${n(x0)} ${n(y)}C${n(x0 + 90)} ${n(y - r)} ${n(x0 + 220)} ${n(y - r)} ${n(x0 + 320)} ${n(y - r)}L${n(x1)} ${n(y - r)}L${n(x1)} ${n(y + r)}L${n(x0 + 320)} ${n(y + r)}C${n(x0 + 220)} ${n(y + r)} ${n(x0 + 90)} ${n(y + r)} ${n(x0)} ${n(y)}Z`) +
    pens.accent(`M${n(x0 + 420)} ${n(y - r)}L${n(x0 + 420)} ${n(y + r)}`)
  );
}

/** Exhaust flame: an outer and an inner tongue with shock diamonds down the middle. */
function flame(x: number, y: number, r: number, len: number, pens: Pens, accentOpacity: (d: string, o: number) => string): string {
  if (len <= 0) return "";
  const tongue = (k: number, l: number) => `M${n(x)} ${n(y - r * k)}C${n(x + l * 0.35)} ${n(y - r * k * 1.05)} ${n(x + l * 0.7)} ${n(y - r * k * 0.5)} ${n(x + l)} ${n(y)}C${n(x + l * 0.7)} ${n(y + r * k * 0.5)} ${n(x + l * 0.35)} ${n(y + r * k * 1.05)} ${n(x)} ${n(y + r * k)}`;
  const gems: string[] = [];
  const step = r * 1.25;
  for (let i = 0; (i + 1) * step < len * 0.72; i++) {
    const a = x + (i + 0.15) * step, h = r * 0.5 * (1 - (i * step) / len), m = a + step * 0.45, b = a + step * 0.9;
    gems.push(`M${n(a)} ${n(y)}L${n(m)} ${n(y - h)}L${n(b)} ${n(y)}L${n(m)} ${n(y + h)}Z`);
  }
  return accentOpacity(tongue(0.96, len), 0.14) + pens.accent(tongue(0.96, len)) + accentOpacity(gems.join(""), 0.3);
}

/** Everything a lifting surface shows from above: outline, control surfaces, slat line and ribs. */
function surface(q: Quad, s: Spec, main: boolean, pens: Pens): string {
  const both = (f: (side: 1 | -1) => string) => f(1) + f(-1);
  const at = (a: number, c: number, side: number): Pt2 => { const p = quadAt(q, a, c); return [p[0], p[1] * side]; };
  return both((side) => {
    const edge = (a0: number, a1: number, c: number) => `M${xy(at(a0, c, side))}L${xy(at(a1, c, side))}`;
    const chord = (a: number, c0: number, c1: number) => `M${xy(at(a, c0, side))}L${xy(at(a, c1, side))}`;
    let lines = "";
    if (main) {
      const f = s.flap;
      lines += edge(0.06, 0.94, 0.09) + edge(0.07, 0.5, f) + edge(0.54, 0.9, f);
      for (const a of [0.07, 0.5, 0.54, 0.9]) lines += chord(a, f, 1);
      for (let i = 1; i <= s.ribs; i++) lines += chord(i / (s.ribs + 1), 0.09, f);
      lines += edge(0.02, 0.9, 0.42);
    } else lines += edge(0.1, 0.92, 0.62);
    const stripe = main ? pens.accent(chord(s.stripe, 0.09, s.flap) + chord(s.stripe + 0.035, 0.09, s.flap)) : "";
    return pens.panel(poly(side > 0 ? q : mirror(q))) + pens.detail(lines) + stripe;
  });
}

function topView(j: Airframe, s: Spec, p: P, flameLen: number, pens: Pens, wash: (d: string, o: number) => string): string {
  const half = j.body.map((b): Pt2 => [b[0], b[1]]);
  const both = (d: (side: 1 | -1) => string) => d(1) + d(-1);
  const end = half[half.length - 1]!;
  let out = "";

  for (const z of j.nozzles) for (const side of z.y ? [1, -1] : [1]) out += flame(z.x1, z.y * side, z.r1 * 0.92, flameLen, pens, wash);

  // Missiles hang under the wing, so only what sticks out ahead of it or behind it shows.
  if (p.stores && !j.faceted) {
    const rows = s.rounds === 2 ? [0.42, 0.68] : [0.55];
    for (const a of rows) out += both((side) => { const q = quadAt(j.wing, a, 0); return missile(q[0] - 900, q[1] * side, 3300, pens); });
  }
  const canard = j.tail[0][0] < j.wing[0][0];
  out += surface(j.tail, s, false, pens);
  if (j.strake) out += both((side) => pens.panel(poly(side > 0 ? j.strake! : mirror(j.strake!))));
  out += surface(j.wing, s, true, pens);
  if (p.stores && !j.faceted) out += both((side) => missile(j.wing[1][0] - 700, (j.wing[2][1] + 75) * side, 2900, pens));
  if (canard) out += pens.detail(both((side) => `M${n(j.tail[0][0] - 250)} ${n(j.tail[0][1] * side)}L${n(j.tail[3][0] + 250)} ${n(j.tail[3][1] * side)}`));

  for (const z of j.nozzles)
    out += (z.y ? [1, -1] : [1]).map((side) => {
      const y = z.y * side, lines: string[] = [];
      for (let i = 1; i < s.petals; i++) { const k = Math.cos((i / s.petals) * Math.PI); lines.push(`M${n(z.x0 + 260)} ${n(y + k * z.r0)}L${n(z.x1)} ${n(y + k * z.r1)}`); }
      const tail = j.faceted
        // Flat nozzle with a sawtooth lip.
        ? `M${n(z.x0)} ${n(y - z.r0)}L${n(z.x1 - 350)} ${n(y - z.r1)}L${n(z.x1)} ${n(y - z.r1 * 0.5)}L${n(z.x1 - 350)} ${n(y)}L${n(z.x1)} ${n(y + z.r1 * 0.5)}L${n(z.x1 - 350)} ${n(y + z.r1)}L${n(z.x0)} ${n(y + z.r0)}Z`
        : poly([[z.x0, y - z.r0], [z.x0 + 300, y - z.r0], [z.x1, y - z.r1], [z.x1, y + z.r1], [z.x0 + 300, y + z.r0], [z.x0, y + z.r0]]);
      return pens.dark(tail) + pens.detail(j.faceted ? `M${n(z.x0 + 500)} ${n(y - z.r0 * 0.93)}L${n(z.x0 + 500)} ${n(y + z.r0 * 0.93)}` : lines.join("") + `M${n(z.x0 + 300)} ${n(y - z.r0)}L${n(z.x0 + 300)} ${n(y + z.r0)}`);
    }).join("");

  // Intakes stand a little proud of the fuselage, which covers the rest of them.
  out += both((side) => pens.panel(poly(side > 0 ? j.intake.top : mirror(j.intake.top))));
  // Fuselage, then what sits on it.
  const tail: Pt2[] = j.nozzles[0]!.y ? [[end[0] + 500, end[1] * 0.35], [end[0] + 900, 0]] : [];
  const edge = [...half, ...tail];
  out += pens.panel(trace(half, j.faceted) + poly(tail.length ? [...tail, ...mirror(tail).reverse()] : [], false).replace("M", "L") + trace(mirror(half).reverse(), j.faceted, false) + "Z");
  const frames: string[] = [];
  const from = j.canopy[j.canopy.length - 1]![0] + 200, to = j.body[j.body.length - 1]![0] - 200;
  for (let i = 0; i < s.frames; i++) {
    const x = from + ((to - from) * i) / (s.frames - 1), y = level(edge, 1, x) * 0.94;
    // Panel joints zigzag on the stealth jet.
    frames.push(j.faceted ? `M${n(x)} ${n(-y)}L${n(x + 260)} ${n(-y * 0.5)}L${n(x)} 0L${n(x + 260)} ${n(y * 0.5)}L${n(x)} ${n(y)}` : `M${n(x)} ${n(-y)}L${n(x)} ${n(y)}`);
  }
  const radome = j.canopy[0]![0] * 0.62, ry = level(half, 1, radome);
  frames.push(j.faceted ? `M${n(radome)} ${n(-ry)}L${n(radome + 260)} 0L${n(radome)} ${n(ry)}` : `M${n(radome)} ${n(-ry)}Q${n(radome + 130)} 0 ${n(radome)} ${n(ry)}`);
  const inner = (k: number) => both((side) => trace(half.filter((h) => h[0] >= from - 1500).map(([x, y]): Pt2 => [x, y * k * side]), j.faceted));
  out += pens.detail(frames.join("") + inner(0.62));
  // Spine from the canopy back to the fins, with an accent line along it.
  const c1 = j.canopy[j.canopy.length - 1]![0];
  out += pens.accent(`M${n(c1 + 300)} 0L${n(to)} 0`);

  const glass = j.canopy.map((c): Pt2 => [c[0], c[1]]);
  out += pens.dark(shape(glass, mirror(glass), false));
  const bow = j.canopy[2]!, arch = j.canopy[3]!;
  out += pens.detail(`M${n(bow[0])} ${n(-bow[1])}Q${n(bow[0] - 260)} 0 ${n(bow[0])} ${n(bow[1])}M${n(arch[0] + 500)} ${n(-level(j.canopy, 1, arch[0] + 500))}L${n(arch[0] + 500)} ${n(level(j.canopy, 1, arch[0] + 500))}`);

  // Fins seen from above: a thin blade when upright, a narrow panel when they lean.
  for (const f of j.fins) {
    const lean = f.lean * s.lean, tip: Pt2 = [f.tip[0] + s.sweep, f.tip[1] + s.sweep * 0.5];
    if (!f.y) out += pens.panel(poly([[f.root[0], 0], [f.root[0] + 900, 70], [f.root[1], 55], [tip[1], 20], [tip[1], -20], [f.root[1], -55], [f.root[0] + 900, -70]])) + pens.detail(`M${n(tip[0])} 0L${n(tip[1])} 0`);
    else out += both((side) => {
      const q: Quad = [[f.root[0], f.y], [tip[0], f.y + lean], [tip[1], f.y + lean], [f.root[1], f.y]];
      const at = (a: number, c: number): Pt2 => { const v = quadAt(q, a, c); return [v[0], v[1] * side]; };
      return pens.panel(poly(side > 0 ? q : mirror(q))) + pens.detail(`M${xy(at(0.12, 0.7))}L${xy(at(0.9, 0.7))}`);
    });
  }
  // Nose probe.
  if (!j.faceted) out += pens.detail("M0 0L-850 0");
  return out;
}

/** Side view, nose to the left. Heights are negated because SVG y runs down. */
function sideView(j: Airframe, s: Spec, p: P, flameLen: number, pens: Pens, wash: (d: string, o: number) => string): string {
  const top = j.body.map((b): Pt2 => [b[0], -b[3]]), bottom = j.body.map((b): Pt2 => [b[0], -b[2]]);
  const neg = (pts: readonly Pt2[]): Pt2[] => pts.map(([x, z]) => [x, -z]);
  let out = "";
  const nz = j.nozzles[0]!;
  const ry = j.faceted ? 0.6 : 1;
  out += flame(nz.x1, -nz.z, nz.r1 * 0.92 * ry, flameLen, pens, wash);

  const finSide = (f: Fin, dx: number): string => {
    const tip: Pt2 = [f.tip[0] + s.sweep + dx, f.tip[1] + s.sweep * 0.5 + dx];
    const z0 = -f.z + 160, z1 = -(f.z + f.height);
    const q: Quad = [[f.root[0] + dx, z0], [tip[0], z1], [tip[1], z1], [f.root[1] + dx, z0]];
    const at = (a: number, c: number) => xy(quadAt(q, a, c));
    return (
      pens.panel(poly(q)) +
      pens.detail(`M${at(0.16, 0.72)}L${at(0.9, 0.72)}M${at(0.16, 0.72)}L${at(0.16, 1)}M${at(0.9, 0)}L${at(0.9, 1)}M${at(0.1, 0.12)}L${at(0.9, 0.12)}`) +
      pens.accent(`M${at(0.74, 0)}L${at(0.74, 0.72)}M${at(0.8, 0)}L${at(0.8, 0.72)}`)
    );
  };
  out += j.fins.map((f) => finSide(f, 0)).join("");

  // Nozzle.
  const z0 = -nz.z, a = nz.r0 * ry, b = nz.r1 * ry, petals: string[] = [];
  for (let i = 1; i < s.petals; i++) { const k = Math.cos((i / s.petals) * Math.PI); petals.push(`M${n(nz.x0 + 300)} ${n(z0 + k * a)}L${n(nz.x1)} ${n(z0 + k * b)}`); }
  out += pens.dark(poly([[nz.x0, z0 - a], [nz.x0 + 300, z0 - a], [nz.x1, z0 - b], [nz.x1, z0 + b], [nz.x0 + 300, z0 + a], [nz.x0, z0 + a]])) +
    pens.detail((j.faceted ? "" : petals.join("")) + `M${n(nz.x0 + 300)} ${n(z0 - a)}L${n(nz.x0 + 300)} ${n(z0 + a)}`);

  // Canopy sits into the fuselage.
  const glass = j.canopy.map((c): Pt2 => [c[0], -c[3]]);
  out += pens.dark(trace(glass, false) + `L${n(glass[0]![0])} ${n(glass[0]![1] + 120)}Z`);
  const bow = j.canopy[2]!, rear = j.canopy[4]!;
  out += pens.detail(`M${n(bow[0])} ${n(-bow[3])}Q${n(bow[0] - 60)} ${n(-(bow[3] + bow[2]) / 2)} ${n(bow[0] - 260)} ${n(-bow[2])}M${n(rear[0])} ${n(-rear[3])}L${n(rear[0] + 120)} ${n(-rear[2])}`);

  out += pens.panel(shape(top, bottom, j.faceted));
  const frames: string[] = [];
  const from = j.intake.side[2]![0] + 200, to = j.body[j.body.length - 1]![0] - 150;
  for (let i = 0; i < s.frames; i++) {
    const x = from + ((to - from) * i) / (s.frames - 1), t = level(j.body, 3, x) - 40, d = level(j.body, 2, x) + 40;
    frames.push(j.faceted ? `M${n(x)} ${n(-t)}L${n(x + 180)} ${n(-(t + d) / 2)}L${n(x)} ${n(-d)}` : `M${n(x)} ${n(-t)}Q${n(x + 70)} ${n(-(t + d) / 2)} ${n(x)} ${n(-d)}`);
  }
  const rx = j.canopy[0]![0] * 0.62;
  frames.push(`M${n(rx)} ${n(-level(j.body, 3, rx))}L${n(rx + (j.faceted ? 220 : 60))} ${n(-(level(j.body, 3, rx) + level(j.body, 2, rx)) / 2)}L${n(rx)} ${n(-level(j.body, 2, rx))}`);
  const belt = j.body.filter((q) => q[0] >= rx).map((q): Pt2 => [q[0], -(q[3] * 0.45 + q[2] * 0.1)]);
  out += pens.detail(frames.join("") + trace(belt, j.faceted));
  // Accent line from the radome to the intake.
  out += pens.accent(trace(j.body.filter((q) => q[0] >= rx && q[0] <= j.intake.side[0]![0]).map((q): Pt2 => [q[0], -(q[3] * 0.62 + q[2] * 0.05)]), j.faceted));

  // Intake: a raked mouth and the trunk behind it.
  const [i0, i1, i2, i3] = neg(j.intake.side) as [Pt2, Pt2, Pt2, Pt2];
  out += pens.panel(poly([i0, i1, i2, i3])) + pens.dark(poly([i0, i1, mix2(i1, i2, 0.09), mix2(i0, i3, 0.09)]));

  // Surfaces seen edge on: thin blades.
  const blade = (q: Quad, z: number, t: number): string =>
    pens.panel(`M${n(q[0][0])} ${n(-z)}C${n(q[0][0] + (q[3][0] - q[0][0]) * 0.2)} ${n(-z - t)} ${n(q[0][0] + (q[3][0] - q[0][0]) * 0.5)} ${n(-z - t)} ${n(Math.max(q[3][0], q[2][0]))} ${n(-z)}C${n(q[0][0] + (q[3][0] - q[0][0]) * 0.5)} ${n(-z + t * 0.7)} ${n(q[0][0] + (q[3][0] - q[0][0]) * 0.2)} ${n(-z + t * 0.7)} ${n(q[0][0])} ${n(-z)}Z`);
  out += blade(j.tail, j.tailZ, 75);
  if (p.stores && !j.faceted) {
    const q = quadAt(j.wing, s.rounds === 2 ? 0.42 : 0.55, 0);
    out += pens.panel(poly([[q[0] + 300, -j.wingZ], [q[0] + 1700, -j.wingZ], [q[0] + 1500, -j.wingZ + 330], [q[0] + 400, -j.wingZ + 330]])) + missile(q[0] - 700, -j.wingZ + 400, 3300, pens);
  }
  out += blade(j.wing, j.wingZ, 125);
  if (p.stores && !j.faceted) out += missile(j.wing[1][0] - 700, -j.wingZ, 2900, pens);
  if (!j.faceted) out += pens.detail(`M0 ${n(-j.body[0]![3])}L-850 ${n(-j.body[0]![3])}`);
  return out;
}

/* ---------- airflow ---------- */

/** Streamlines that part around an outline and close up again behind it. */
function flow(env: readonly Pt2[], levels: readonly number[], from: number, to: number, phase: number, side: 1 | -1): string {
  const step = 900, tail = env[env.length - 1]![0];
  const count = Math.ceil((to - from) / step) + 2;
  const height = (x: number): number => {
    if (x <= env[0]![0] || x >= tail) return 0;
    const i = env.findIndex((q) => q[0] > x), a = env[i - 1]!, b = env[i]!, t = (x - a[0]) / (b[0] - a[0]);
    return a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t);
  };
  return levels.map((h, i) => smoothPath(Array.from({ length: count }, (_, k): Pt2 => {
    const x = from + k * step;
    const wake = x > tail * 0.6 ? Math.sin(x / 1300 + phase + i * 0.5) * Math.min(1, (x - tail * 0.6) / 3000) * 130 * Math.exp(-h / 3500) : 0;
    return [x, side * (Math.hypot(h, height(x)) + wake)];
  }))).join("");
}

export const afterburner: Generator<P> = {
  id: "afterburner",
  name: "Afterburner",
  description: "A fighter jet in clean outline, from above and from the side: twin-tail, delta or stealth, with its control surfaces, canopy, intakes and a lit afterburner, all drawn to one scale.",
  params,
  presets,
  trueBlack: { bg: ["bg"] },
  render(p, size, rng) {
    const u = unit(size);
    const spec = specFrom(rng);
    const phase = rng() * Math.PI * 2;
    const jet = JETS[p.jet as JetId] ?? JETS.twin;
    const text = layoutText(p, size, { padding: 0.8 });
    const ink = esc(p.ink), accent = esc(p.accent);
    const panelFill = esc(mix(p.bg, p.ink, p.tint)), darkFill = esc(mix(p.bg, p.ink, p.tint * 0.3));

    // The jet goes in the tallest band the quote and the lock-screen clock leave free.
    const free = freeRows(size.h, text.zones, size.w * 0.05, size.w * 0.95);
    const band = free.to - free.from > size.h * 0.25 ? free : { from: 0, to: size.h };
    const bh = band.to - band.from, cy = (band.from + band.to) / 2;

    const flameLen = p.flame * jet.length * 0.3;
    const x0 = jet.faceted ? 0 : -850, x1 = Math.max(jet.length, jet.tail[3][0]) + flameLen;
    const len = x1 - x0;
    const high = jetTop(jet), low = jetBottom(jet) - (p.stores && !jet.faceted ? 120 : 0);
    const tall = high - low;
    const wide = jet.span + (p.stores && !jet.faceted ? 700 : 0);

    /** One view in jet millimetres. (x, y) is where the centre of its box lands. */
    const place = (view: "side" | "top", x: number, y: number, s: number, deg: number): string => {
      const w = Math.max(0.5, 0.16 * u * p.weight) / s;
      const pens: Pens = {
        panel: (d) => `<path d="${d}" fill="${panelFill}"/>`,
        dark: (d) => `<path d="${d}" fill="${darkFill}"/>`,
        detail: (d) => `<path d="${d}" stroke-width="${n(w * 0.5)}" stroke-opacity="0.62"/>`,
        accent: (d) => `<path d="${d}" stroke="${accent}" stroke-width="${n(w * 1.1)}"/>`,
      };
      const wash = (d: string, o: number) => `<path d="${d}" fill="${accent}" fill-opacity="${o}" stroke="${accent}" stroke-width="${n(w * 0.45)}" stroke-opacity="0.7"/>`;
      const single = p.view !== "both";
      const rad = (deg * Math.PI) / 180, co = Math.abs(Math.cos(rad)), si = Math.abs(Math.sin(rad));
      const reach = (size.w * co + size.h * si) / s, across = (size.w * si + size.h * co) / s;
      const midX = (x0 + x1) / 2, midY = view === "side" ? -(high + low) / 2 : 0;

      let air = "";
      // With both views up the lines would cross the other view, so the tunnel only runs around one.
      if (p.backdrop === "flow" && single) {
        const gap = Math.max(380, (2.5 * u) / s);
        const rows = Array.from({ length: 34 }, (_, i) => (i + 0.5) * gap * (1 + i * 0.03)).filter((h) => h < across);
        const a = midX - reach / 2 - 1800, b = midX + reach / 2 + 1800;
        const env = (top: number, peak: number): Pt2[] => [[-3500, 0], [0, top * 0.12], [jet.length * 0.4, top * 0.45], [peak, top * 1.05], [jet.length * 1.05, top * 0.55], [jet.length * 1.35, top * 0.16], [jet.length * 1.9, 0]];
        const d = view === "top"
          ? flow(env(wide / 2, jet.wing[2][0] - 300), rows, a, b, phase, 1) + flow(env(wide / 2, jet.wing[2][0] - 300), rows, a, b, phase, -1)
          : flow(env(high, jet.fins[0]!.tip[0]), rows, a, b, phase, -1) + flow(env(-low, jet.length * 0.5), rows, a, b, phase, 1);
        air = `<path d="${d}" stroke-width="${n(w * 0.55)}" stroke-opacity="0.34"/>`;
      }
      const axis = view === "top" ? `<path d="M${n(x0 - 900)} 0L${n(x1 + 900)} 0" stroke-width="${n(w * 0.5)}" stroke-opacity="0.5" stroke-dasharray="${n(w * 14)} ${n(w * 4)} ${n(w * 2)} ${n(w * 4)}"/>` : "";
      const art = view === "side" ? sideView(jet, spec, p, flameLen, pens, wash) : topView(jet, spec, p, flameLen, pens, wash);
      return (
        `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(deg)}) scale(${s.toFixed(6)}) translate(${n(-midX)} ${n(-midY)})" stroke-width="${n(w)}">` +
        air + axis + art + (p.dims ? dimensions(view, w, (1.25 * u) / s) : "") + `</g>`
      );
    };

    const dimensions = (view: "side" | "top", w: number, fs: number): string => {
      const tick = fs * 0.4, label = 1.25 * u >= 5;
      let d = "", words = "";
      if (view === "side") {
        const y = -low + fs * 2.6;
        d = `M0 ${n(-jet.body[0]![2] + fs)}V${n(y + tick)}M${jet.length} ${n(fs * 1.2 + 400)}V${n(y + tick)}M0 ${n(y)}H${jet.length}M${n(-tick)} ${n(y + tick)}L${n(tick)} ${n(y - tick)}M${n(jet.length - tick)} ${n(y + tick)}L${n(jet.length + tick)} ${n(y - tick)}`;
        words = `<text x="${n(jet.length / 2)}" y="${n(y - fs * 0.5)}">${jet.length}</text>`;
      } else {
        const x = x0 - fs * 2.2, h = jet.span / 2, tip = jet.wing[1][0] - 900;
        d = `M${n(tip)} ${n(-h)}H${n(x - tick)}M${n(tip)} ${n(h)}H${n(x - tick)}M${n(x)} ${n(-h)}V${n(h)}M${n(x - tick)} ${n(-h + tick)}L${n(x + tick)} ${n(-h - tick)}M${n(x - tick)} ${n(h + tick)}L${n(x + tick)} ${n(h - tick)}`;
        words = `<text transform="translate(${n(x - fs * 0.5)} ${n(-h / 2)}) rotate(-90)">${jet.span}</text>`;
      }
      return `<path d="${d}" stroke-width="${n(w * 0.5)}" stroke-opacity="0.7"/>` + (label ? `<g font-family="${esc(fontStack("mono"))}" font-size="${n(fs)}" text-anchor="middle" fill="${ink}" fill-opacity="0.8" stroke="none">${words}</g>` : "");
    };

    let art: string;
    const portrait = size.h > size.w * 1.3;
    if (p.view !== "both") {
      const view = p.view === "top" ? "top" : "side";
      // From above the jet climbs the screen on a phone; the side view always flies across it.
      const deg = (view === "top" && portrait ? 90 : 0) + p.tilt;
      const a = (deg * Math.PI) / 180, c = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a));
      const h = view === "top" ? wide : tall;
      const s = Math.min((size.w * 0.86) / (len * c + h * sn), (bh * 0.84) / (len * sn + h * c)) * p.scale;
      art = place(view, size.w / 2, cy, s, deg);
    } else if (portrait) {
      // Top view standing upright over a level side view, both at one scale.
      const gap = 7 * u, room = bh * 0.84 - gap;
      const s = Math.min(room / (len + tall), (size.w * 0.84) / Math.max(len, wide)) * p.scale;
      const y0 = cy - ((len + tall) * s + gap) / 2;
      art = place("top", size.w / 2, y0 + (len * s) / 2, s, 90) + place("side", size.w / 2, y0 + len * s + gap + (tall * s) / 2, s, 0);
    } else {
      const gap = 1100, foot = p.dims ? 4 * u : 0;
      const total = wide + gap + tall;
      const s = Math.min((size.w * 0.84) / len, (bh * 0.88 - foot) / total) * p.scale;
      const y0 = cy - (total * s + foot) / 2;
      art = place("top", size.w / 2, y0 + (wide * s) / 2, s, 0) + place("side", size.w / 2, y0 + (wide + gap + tall / 2) * s, s, 0);
    }

    let grid = "";
    if (p.backdrop === "grid") {
      const lines = (step: number, skip: number): string => {
        let d = "";
        for (let i = 1; i * step < size.w; i++) if (!skip || i % skip) d += `M${n(i * step)} 0V${size.h}`;
        for (let i = 1; i * step < size.h; i++) if (!skip || i % skip) d += `M0 ${n(i * step)}H${size.w}`;
        return d;
      };
      grid = `<path d="${lines(u, 5)}" stroke-width="${n(0.04 * u)}" stroke-opacity="0.13"/><path d="${lines(5 * u, 0)}" stroke-width="${n(0.06 * u)}" stroke-opacity="0.24"/>`;
    }

    const body =
      rect(0, 0, size.w, size.h, `fill="${esc(p.bg)}"`) +
      `<g fill="none" stroke="${ink}" stroke-linejoin="round" stroke-linecap="round">${grid}<g mask="url(#ab-zones)">${art}</g></g>` +
      text.svg;
    return svgDoc(size, clearZonesMask("ab-zones", size, text.zones), body);
  },
};
