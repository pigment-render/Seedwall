/**
 * Three original, generic fighter jets in millimetres, shared by Afterburner (line drawing) and
 * Formation (shaded solids). x runs from the nose (0) to the tail, y from the centre line out to
 * one side, z up from the fuselage datum. Only one side is described; the other is its mirror.
 */
export type JetId = "delta" | "twin" | "stealth";
export type Pt2 = readonly [number, number];
export type Pt3 = readonly [number, number, number];

/** A flat surface seen from above: leading edge root and tip, then trailing edge tip and root. */
export type Quad = readonly [Pt2, Pt2, Pt2, Pt2];

/** A slice through the fuselage: position, half width, bottom and top. */
export type Station = readonly [x: number, half: number, bottom: number, top: number];

export interface Fin {
  /** Root and tip chords along x. */
  root: Pt2;
  tip: Pt2;
  height: number;
  /** Root distance from the centre line, root height, and how far the tip leans out. 0 lean = upright. */
  y: number;
  z: number;
  lean: number;
}

export interface Airframe {
  name: string;
  length: number;
  span: number;
  /** Straight facets rather than curves. */
  faceted: boolean;
  body: readonly Station[];
  canopy: readonly Station[];
  wing: Quad;
  wingZ: number;
  /** Small surface: a canard ahead of the wing or a tailplane behind it. */
  tail: Quad;
  tailZ: number;
  /** Root extension ahead of the wing. */
  strake?: readonly Pt2[];
  fins: readonly Fin[];
  /** Engine outlets: centre line offset, radius at the front and back, ends along x. */
  nozzles: readonly { y: number; z: number; r0: number; r1: number; x0: number; x1: number }[];
  /** Air intake as seen from the side (x, z) and from above (x, y). */
  intake: { side: readonly Pt2[]; top: readonly Pt2[] };
}

export const JETS: Record<JetId, Airframe> = {
  delta: {
    name: "Delta",
    length: 15300,
    span: 11000,
    faceted: false,
    body: [
      [0, 0, -70, -70], [500, 190, -260, 110], [1500, 400, -450, 320], [2700, 540, -600, 470], [3900, 640, -690, 560], [4700, 830, -760, 610],
      [6000, 930, -800, 650], [8000, 950, -780, 670], [10000, 920, -730, 650], [12000, 790, -650, 580], [13600, 630, -570, 510], [14400, 560, -520, 480],
    ],
    canopy: [[2600, 0, 440, 450], [3100, 250, 480, 800], [3800, 350, 520, 1060], [4600, 350, 560, 1060], [5400, 260, 600, 870], [6500, 60, 640, 680]],
    wing: [[5900, 850], [12300, 5300], [13250, 5500], [13750, 700]],
    wingZ: -220,
    tail: [[4350, 720], [5850, 2250], [6300, 2280], [5950, 760]],
    tailZ: 300,
    fins: [{ root: [10000, 13900], tip: [13150, 14500], height: 2750, y: 0, z: 560, lean: 0 }],
    nozzles: [{ y: 0, z: -20, r0: 530, r1: 400, x0: 14400, x1: 15300 }],
    intake: { side: [[4650, 330], [4880, -560], [7300, -640], [7300, 300]], top: [[4650, 600], [4800, 980], [6000, 1000], [7600, 950]] },
  },
  twin: {
    name: "Twin-tail",
    length: 18900,
    span: 13400,
    faceted: false,
    body: [
      [0, 0, -60, -60], [700, 250, -270, 170], [2000, 520, -540, 440], [3600, 700, -720, 590], [5200, 820, -820, 650], [6300, 1180, -900, 670], [7200, 1560, -940, 690],
      [9000, 1740, -930, 710], [11500, 1780, -850, 710], [14000, 1740, -720, 640], [16200, 1600, -610, 550], [17300, 1480, -540, 490],
    ],
    canopy: [[3100, 0, 510, 530], [3700, 310, 560, 930], [4600, 430, 600, 1230], [5700, 430, 630, 1240], [6800, 320, 660, 1040], [8300, 90, 690, 740]],
    wing: [[8300, 1650], [11500, 6450], [13050, 6700], [13500, 1650]],
    wingZ: 260,
    tail: [[14300, 1560], [16850, 4450], [17900, 4500], [17400, 1480]],
    tailZ: -20,
    strake: [[4700, 760], [6100, 1180], [7500, 1900], [8900, 2560], [8900, 1650]],
    fins: [{ root: [12700, 16200], tip: [15000, 16700], height: 2650, y: 1380, z: 560, lean: 950 }],
    nozzles: [{ y: 820, z: -40, r0: 600, r1: 450, x0: 17200, x1: 18900 }],
    intake: { side: [[6350, 230], [6900, -860], [9800, -900], [9800, 120]], top: [[6300, 900], [6550, 1620], [8300, 1740], [10000, 1700]] },
  },
  stealth: {
    name: "Stealth",
    length: 18400,
    span: 13000,
    faceted: true,
    body: [
      [0, 0, -40, -40], [1700, 560, -330, 230], [4000, 1060, -610, 500], [6100, 1420, -790, 620], [7300, 2020, -830, 660],
      [10500, 2160, -790, 680], [13600, 1980, -660, 570], [16000, 1620, -480, 400], [17100, 1320, -360, 290],
    ],
    canopy: [[2900, 0, 380, 390], [3800, 360, 480, 860], [4900, 480, 560, 1090], [6000, 430, 610, 1060], [7200, 260, 650, 850], [8300, 0, 670, 680]],
    wing: [[6800, 1850], [12300, 6250], [13500, 6500], [15050, 1780]],
    wingZ: 60,
    tail: [[14750, 1700], [17150, 4150], [17900, 4250], [18150, 2300]],
    tailZ: 0,
    fins: [{ root: [12600, 15900], tip: [14900, 16450], height: 1950, y: 1560, z: 440, lean: 1150 }],
    nozzles: [{ y: 620, z: -30, r0: 470, r1: 380, x0: 16700, x1: 18400 }],
    intake: { side: [[6150, 320], [7100, -760], [9700, -780], [9700, 180]], top: [[6050, 1300], [6900, 2040], [8900, 2120], [9300, 1700]] },
  },
};

export const JET_IDS = Object.keys(JETS) as JetId[];

/** Blend of two points. */
export const mix2 = (a: Pt2, b: Pt2, t: number): Pt2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** A point on a surface: s from root (0) to tip (1), c from leading (0) to trailing edge (1). */
export const quadAt = (q: Quad, s: number, c: number): Pt2 => mix2(mix2(q[0], q[1], s), mix2(q[3], q[2], s), c);

/** Top of the fin above the datum: the highest point of the jet. */
export const jetTop = (j: Airframe): number => Math.max(...j.fins.map((f) => f.z + f.height), ...j.canopy.map((c) => c[3]));
export const jetBottom = (j: Airframe): number => Math.min(...j.body.map((b) => b[2]));

/* ---------- solid ---------- */

export type Part = "body" | "wing" | "flap" | "glass" | "nozzle" | "flame";
/** Which piece of the jet a face belongs to. Whole pieces can be drawn in order, far to near. */
export type Piece = "core" | "glass" | "nozzle" | "right" | "left" | "finRight" | "finLeft";
export interface Face { pts: Pt3[]; part: Part; piece: Piece; /** Flat sheets are seen from both sides. */ sheet: boolean }

/** Where a rounded cross-section is cut, in degrees from its widest point. */
const ROUND = [-70, -35, 0, 35, 70];

function loft(stations: readonly Station[], faceted: boolean, part: Part, out: Face[]): void {
  const ring = ([x, half, bottom, top]: Station): Pt3[] => {
    const mid = (bottom + top) / 2, h = (top - bottom) / 2;
    // Bottom to top along one side, then back down the other.
    const right: Pt3[] = faceted
      ? [[x, half * 0.5, bottom], [x, half, mid], [x, half * 0.45, top]]
      : ROUND.map((d) => [x, Math.cos((d * Math.PI) / 180) * half, mid + Math.sin((d * Math.PI) / 180) * h]);
    return [...right, ...[...right].reverse().map(([a, y, z]): Pt3 => [a, -y, z])];
  };
  const rings = stations.map(ring);
  for (let i = 0; i + 1 < rings.length; i++) {
    const a = rings[i]!, b = rings[i + 1]!;
    for (let k = 0; k < a.length; k++) {
      const m = (k + 1) % a.length;
      out.push({ pts: [a[k]!, a[m]!, b[m]!, b[k]!], part, piece: part === "glass" ? "glass" : "core", sheet: false });
    }
  }
}

/** A flat surface cut into panels. The last row is the control surface along the trailing edge. */
function sheet(at: (s: number, c: number) => Pt3, ns: number, nc: number, piece: Piece, out: Face[]): void {
  for (let i = 0; i < ns; i++)
    for (let k = 0; k < nc; k++) {
      const s0 = i / ns, s1 = (i + 1) / ns, c0 = k / nc, c1 = (k + 1) / nc;
      out.push({ pts: [at(s0, c0), at(s1, c0), at(s1, c1), at(s0, c1)], part: k === nc - 1 ? "flap" : "wing", piece, sheet: true });
    }
}

/** The whole jet as flat faces. Solid faces are wound so that their normal points outwards. */
export function jetMesh(j: Airframe, flame: number): Face[] {
  const out: Face[] = [];
  loft(j.body, j.faceted, "body", out);
  loft(j.canopy, false, "glass", out);
  // Half the fuselage width at x, so wings start at its skin and not inside it.
  const skin = (x: number): number => {
    const i = j.body.findIndex((b) => b[0] > x);
    if (i < 1) return 0;
    const a = j.body[i - 1]!, b = j.body[i]!;
    return (a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])) * 0.97;
  };
  for (const side of [1, -1]) {
    const wingPiece: Piece = side > 0 ? "right" : "left";
    const flat = (q: Quad, z: number, droop: number) => (s: number, c: number): Pt3 => {
      const [x, y] = quadAt(q, s, c);
      return [x, Math.max(y, skin(x)) * side, z + droop * s];
    };
    sheet(flat(j.wing, j.wingZ, -120), 5, 3, wingPiece, out);
    sheet(flat(j.tail, j.tailZ, j.tail[0][0] < j.wing[0][0] ? 120 : -60), 2, 2, wingPiece, out);
    if (j.strake) {
      const edge = j.strake.slice(0, -1);
      for (let i = 0; i + 1 < edge.length; i++) {
        const [x0, y0] = edge[i]!, [x1, y1] = edge[i + 1]!;
        out.push({ pts: [[x0, Math.max(y0, skin(x0)) * side, j.wingZ], [x1, Math.max(y1, skin(x1)) * side, j.wingZ], [x1, skin(x1) * side, j.wingZ], [x0, skin(x0) * side, j.wingZ]], part: "wing", piece: wingPiece, sheet: true });
      }
    }
    for (const f of j.fins) {
      if (side < 0 && f.y === 0) continue;
      sheet((s, c) => {
        const x0 = f.root[0] + (f.tip[0] - f.root[0]) * s, x1 = f.root[1] + (f.tip[1] - f.root[1]) * s;
        return [x0 + (x1 - x0) * c, (f.y + f.lean * s) * side, f.z - 60 + (f.height + 60) * s];
      }, 3, 2, side > 0 ? "finRight" : "finLeft", out);
    }
    for (const z of j.nozzles) {
      if (side < 0 && z.y === 0) continue;
      const k = 10;
      const ring = (x: number, r: number): Pt3[] => Array.from({ length: k }, (_, i) => {
        const a = (i / k) * Math.PI * 2;
        return [x, z.y * side + Math.cos(a) * r, z.z + Math.sin(a) * r * (j.faceted ? 0.6 : 1)];
      });
      const tube = (a: Pt3[], b: Pt3[], part: Part) => {
        for (let i = 0; i < k; i++) out.push({ pts: [a[i]!, a[(i + 1) % k]!, b[(i + 1) % k]!, b[i]!], part, piece: "nozzle", sheet: false });
      };
      tube(ring(z.x0, z.r0), ring(z.x1, z.r1), "nozzle");
      out.push({ pts: ring(z.x1 - 20, z.r1 * 0.96), part: flame > 0 ? "flame" : "nozzle", piece: "nozzle", sheet: true });
    }
  }
  return out;
}
