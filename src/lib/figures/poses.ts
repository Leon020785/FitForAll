/**
 * Egne animerede figurer: en enkel figur set fra siden, der bevæger sig mellem to stillinger.
 * Alt er tegnet her i koden – ingen billeder med ukendt licens.
 *
 * Vinkler i grader, absolutte: 0 = lige ned, 90 = frem (mod højre), 180 = lige op, -90 = tilbage.
 */

export const SEG = { torso: 28, neck: 8, upperArm: 15, forearm: 14, thigh: 20, shin: 20, foot: 5 } as const;
export const GROUND = 92;

export type Limb = readonly [number, number];

export interface Pose {
  /** Hoften (x, y) i en 100×100-boks. */
  hip: Limb;
  /** Overkroppens retning fra hoften (180 = oprejst). */
  torso: number;
  /** Arm nær/fjern: [overarm, underarm]. */
  armN: Limb;
  armF: Limb;
  /** Ben nær/fjern: [lår, underben]. */
  legN: Limb;
  legF: Limb;
}

export type Equipment =
  | 'none'
  | 'barbell'
  | 'dumbbell'
  | 'kettlebell'
  | 'racket'
  | 'ball'
  | 'club'
  | 'bike'
  | 'pullBar'
  | 'bench'
  | 'benchLow'
  | 'box'
  | 'cable'
  | 'water'
  | 'rope';

export interface Motion {
  a: Pose;
  b: Pose;
  /** Millisekunder for én vej (A → B). */
  ms: number;
  equipment: Equipment;
  /** Udstyret følger den fjerne hånd i stedet for den nære (fx ketsjer i slagarmen). */
  holdFar?: boolean;
}

export interface Point {
  x: number;
  y: number;
}

export interface Skeleton {
  head: Point;
  neck: Point;
  hip: Point;
  elbowN: Point;
  handN: Point;
  elbowF: Point;
  handF: Point;
  kneeN: Point;
  footN: Point;
  toeN: Point;
  kneeF: Point;
  footF: Point;
  toeF: Point;
}

const RAD = Math.PI / 180;

function step(from: Point, angle: number, length: number): Point {
  return { x: from.x + Math.sin(angle * RAD) * length, y: from.y + Math.cos(angle * RAD) * length };
}

/** Udregner leddene for en stilling. */
export function skeleton(p: Pose): Skeleton {
  const hip = { x: p.hip[0], y: p.hip[1] };
  const neck = step(hip, p.torso, SEG.torso);
  const head = step(neck, p.torso, SEG.neck);
  const elbowN = step(neck, p.armN[0], SEG.upperArm);
  const handN = step(elbowN, p.armN[1], SEG.forearm);
  const elbowF = step(neck, p.armF[0], SEG.upperArm);
  const handF = step(elbowF, p.armF[1], SEG.forearm);
  const kneeN = step(hip, p.legN[0], SEG.thigh);
  const footN = step(kneeN, p.legN[1], SEG.shin);
  const toeN = step(footN, p.legN[1] + 90, SEG.foot);
  const kneeF = step(hip, p.legF[0], SEG.thigh);
  const footF = step(kneeF, p.legF[1], SEG.shin);
  const toeF = step(footF, p.legF[1] + 90, SEG.foot);
  return { head, neck, hip, elbowN, handN, elbowF, handF, kneeN, footN, toeN, kneeF, footF, toeF };
}

const mix = (a: number, b: number, t: number) => {
  return a + (b - a) * t;
};

/** Stillingen et sted mellem A (t = 0) og B (t = 1). */
export function between(a: Pose, b: Pose, t: number): Pose {
  return {
    hip: [mix(a.hip[0], b.hip[0], t), mix(a.hip[1], b.hip[1], t)],
    torso: mix(a.torso, b.torso, t),
    armN: [mix(a.armN[0], b.armN[0], t), mix(a.armN[1], b.armN[1], t)],
    armF: [mix(a.armF[0], b.armF[0], t), mix(a.armF[1], b.armF[1], t)],
    legN: [mix(a.legN[0], b.legN[0], t), mix(a.legN[1], b.legN[1], t)],
    legF: [mix(a.legF[0], b.legF[0], t), mix(a.legF[1], b.legF[1], t)],
  };
}

const f = (n: number) => {
  return Math.round(n * 10) / 10;
};

/** SVG-sti for nær eller fjern side (arm + ben). */
export function limbPath(s: Skeleton, side: 'N' | 'F'): string {
  const e = side === 'N' ? s.elbowN : s.elbowF;
  const h = side === 'N' ? s.handN : s.handF;
  const k = side === 'N' ? s.kneeN : s.kneeF;
  const ft = side === 'N' ? s.footN : s.footF;
  const t = side === 'N' ? s.toeN : s.toeF;
  return (
    `M${f(s.neck.x)} ${f(s.neck.y)}L${f(e.x)} ${f(e.y)}L${f(h.x)} ${f(h.y)}` +
    `M${f(s.hip.x)} ${f(s.hip.y)}L${f(k.x)} ${f(k.y)}L${f(ft.x)} ${f(ft.y)}L${f(t.x)} ${f(t.y)}`
  );
}

export function torsoPath(s: Skeleton): string {
  return `M${f(s.hip.x)} ${f(s.hip.y)}L${f(s.neck.x)} ${f(s.neck.y)}`;
}

/** Udstyr, der følger hånden (vægtstang, håndvægt, ketsjer, bold osv.). */
export function equipmentPath(s: Skeleton, eq: Equipment, holdFar = false): string {
  const h = holdFar ? s.handF : s.handN;
  const e = holdFar ? s.elbowF : s.elbowN;
  const x = f(h.x);
  const y = f(h.y);
  const circle = (cx: number, cy: number, r: number) =>
    `M${f(cx - r)} ${f(cy)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;
  switch (eq) {
    case 'barbell':
      // Set fra siden: en vægtskive med stangen i midten.
      return circle(x, y, 8) + circle(x, y, 1.5);
    case 'dumbbell':
      return circle(x, y, 3.5);
    case 'kettlebell':
      return circle(x, y + 5, 4.5) + `M${f(x - 2)} ${f(y + 1)}L${x} ${y}L${f(x + 2)} ${f(y + 1)}`;
    case 'ball':
      return circle(x + 3, y - 3, 4.5);
    case 'racket': {
      // Ketsjeren fortsætter underarmens retning.
      const dx = h.x - e.x;
      const dy = h.y - e.y;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const hx = h.x + ux * 9;
      const hy = h.y + uy * 9;
      return `M${x} ${y}L${f(hx)} ${f(hy)}` + circle(hx + ux * 5, hy + uy * 5, 5);
    }
    case 'club': {
      const dx = h.x - e.x;
      const dy = h.y - e.y;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      const ex = h.x + (dx / len) * 22;
      const ey = h.y + (dy / len) * 22;
      return `M${x} ${y}L${f(ex)} ${f(ey)}L${f(ex + 4)} ${f(ey)}`;
    }
    case 'rope':
      return `M${x} ${y}Q${f(x + 8)} ${f(y + 30)} ${f(s.footN.x)} ${GROUND}`;
    default:
      return '';
  }
}

/** Fast udstyr, der ikke bevæger sig (cykel, stang over hovedet, bænk, kabel, vand). */
export function fixedPath(eq: Equipment): string {
  switch (eq) {
    case 'bike':
      return 'M14 80a12 12 0 1 0 24 0a12 12 0 1 0 -24 0M62 80a12 12 0 1 0 24 0a12 12 0 1 0 -24 0M26 80L40 58L66 58L74 80M40 58L50 80L26 80M66 58L64 48L58 46M40 58L38 52L34 52';
    case 'pullBar':
      return 'M18 6L82 6';
    case 'bench':
      return 'M14 76L70 76M22 76L22 92M62 76L62 92';
    case 'benchLow':
      return 'M6 76L34 76M10 76L10 92M30 76L30 92';
    case 'box':
      return 'M54 92L54 73L84 73L84 92';
    case 'cable':
      return 'M88 6L88 92M88 18L82 18';
    case 'water':
      return 'M4 66q6 -4 12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0';
    default:
      return '';
  }
}

// ---------------------------------------------------------------------------
// Stillinger. Standard: står oprejst og kigger mod højre, fødderne ved x ≈ 48.

const STAND: Pose = { hip: [48, 52], torso: 180, armN: [0, 0], armF: [0, 0], legN: [0, 0], legF: [0, 0] };

const pose = (p: Partial<Pose>): Pose => ({ ...STAND, ...p });

const m = (a: Partial<Pose>, b: Partial<Pose>, equipment: Equipment = 'none', ms = 1100, holdFar = false): Motion => ({
  a: pose(a),
  b: pose(b),
  ms,
  equipment,
  holdFar,
});

/** Alle bevægelser. Nøglen er et bevægelsesmønster, ikke en bestemt øvelse. */
export const MOTIONS = {
  // --- Styrke ---
  squat: m(
    { armN: [-30, 160], armF: [-30, 160] },
    { hip: [35, 70], torso: 140, armN: [-70, 120], armF: [-70, 120], legN: [80, -20], legF: [80, -20] },
    'barbell',
    1300,
  ),
  gobletSquat: m(
    { armN: [20, 160], armF: [20, 160] },
    { hip: [35, 70], torso: 150, armN: [40, 170], armF: [40, 170], legN: [80, -20], legF: [80, -20] },
    'kettlebell',
    1300,
  ),
  deadlift: m(
    { hip: [32, 60], torso: 112, armN: [-8, -8], armF: [-8, -8], legN: [48, 6], legF: [48, 6] },
    { hip: [48, 52], torso: 182, armN: [-4, -4], armF: [-4, -4] },
    'barbell',
    1300,
  ),
  rdl: m(
    { hip: [46, 52], torso: 182, armN: [-4, -4], armF: [-4, -4], legN: [4, 0], legF: [4, 0] },
    { hip: [38, 55], torso: 110, armN: [-25, -25], armF: [-25, -25], legN: [30, 0], legF: [30, 0] },
    'barbell',
    1300,
  ),
  benchPress: m(
    { hip: [60, 71], torso: -90, armN: [180, 180], armF: [180, 180], legN: [90, 0], legF: [90, 0] },
    { hip: [60, 71], torso: -90, armN: [100, -165], armF: [100, -165], legN: [90, 0], legF: [90, 0] },
    'bench',
    1200,
  ),

  inclinePress: m(
    { hip: [30, 68], torso: 140, armN: [150, 150], armF: [150, 150], legN: [70, 0], legF: [70, 0] },
    { hip: [30, 68], torso: 140, armN: [-120, 160], armF: [-120, 160], legN: [70, 0], legF: [70, 0] },
    'dumbbell',
    1200,
  ),
  overheadPress: m(
    { armN: [-20, 170], armF: [-20, 170] },
    { armN: [178, 178], armF: [178, 178] },
    'barbell',
    1100,
  ),
  row: m(
    { hip: [38, 55], torso: 120, armN: [0, 0], armF: [0, 0], legN: [30, 0], legF: [30, 0] },
    { hip: [38, 55], torso: 120, armN: [-70, 10], armF: [-70, 10], legN: [30, 0], legF: [30, 0] },
    'barbell',
    1000,
  ),
  cableRow: m(
    { hip: [30, 80], torso: 170, armN: [90, 90], armF: [90, 90], legN: [90, 90], legF: [90, 90] },
    { hip: [30, 80], torso: 190, armN: [-20, 90], armF: [-20, 90], legN: [90, 90], legF: [90, 90] },
    'cable',
    1000,
  ),
  pullup: m(
    { hip: [50, 63], armN: [180, 180], armF: [180, 180], legN: [-10, -20], legF: [-10, -20] },
    { hip: [50, 33], armN: [20, 160], armF: [20, 160], legN: [-10, -20], legF: [-10, -20] },
    'pullBar',
    1100,
  ),

  latPulldown: m(
    { hip: [46, 66], armN: [175, 175], armF: [175, 175], legN: [90, 0], legF: [90, 0] },
    { hip: [46, 66], armN: [-140, 160], armF: [-140, 160], legN: [90, 0], legF: [90, 0] },
    'none',
    1100,
  ),
  curl: m({ armN: [0, 0], armF: [0, 0] }, { armN: [5, 160], armF: [5, 160] }, 'dumbbell', 900),
  triceps: m(
    { torso: 172, armN: [10, 150], armF: [10, 150] },
    { torso: 172, armN: [10, 10], armF: [10, 10] },
    'cable',
    900,
  ),
  overheadTriceps: m(
    { armN: [170, -10], armF: [170, -10] },
    { armN: [170, 170], armF: [170, 170] },
    'dumbbell',
    1000,
  ),
  lateralRaise: m({ armN: [10, 10], armF: [-10, -10] }, { armN: [80, 80], armF: [-80, -80] }, 'dumbbell', 1000),
  facePull: m(
    { torso: 186, armN: [90, 90], armF: [90, 90] },
    { torso: 186, armN: [-80, 170], armF: [-80, 170] },
    'cable',
    1000,
  ),
  legPress: m(
    { hip: [30, 78], torso: -140, armN: [20, 60], armF: [20, 60], legN: [150, 80], legF: [150, 80] },
    { hip: [30, 78], torso: -140, armN: [20, 60], armF: [20, 60], legN: [115, 115], legF: [115, 115] },
    'none',
    1200,
  ),

  lunge: m(
    { hip: [44, 52] },
    { hip: [40, 72], legN: [90, 0], legF: [-20, -90] },
    'dumbbell',
    1200,
  ),

  splitSquat: m(
    { hip: [40, 61], legN: [50, 14], legF: [-30, -53] },
    { hip: [40, 72], legN: [90, 0], legF: [-20, -90] },
    'dumbbell',
    1200,
  ),

  stepUp: m(
    { legN: [90, -11], legF: [0, 0] },
    { hip: [64, 32], legN: [0, 0], legF: [-10, -30] },
    'box',
    1200,
  ),

  hipThrust: m(
    { hip: [50, 87], torso: -122, armN: [60, 60], armF: [60, 60], legN: [130, 20], legF: [130, 20] },
    { hip: [52, 72], torso: -90, armN: [80, 80], armF: [80, 80], legN: [90, 0], legF: [90, 0] },
    'benchLow',
    1000,
  ),

  bridge: m(
    { hip: [50, 86], torso: -90, armN: [85, 90], armF: [85, 90], legN: [135, 22], legF: [135, 22] },
    { hip: [50, 74], torso: -64, armN: [85, 90], armF: [85, 90], legN: [100, 6], legF: [100, 6] },
    'none',
    1000,
  ),

  legCurl: m(
    { hip: [48, 71], torso: 92, armN: [0, 0], armF: [0, 0], legN: [-90, -90], legF: [-90, -90] },
    { hip: [48, 71], torso: 92, armN: [0, 0], armF: [0, 0], legN: [-90, 160], legF: [-90, 160] },
    'bench',
    1000,
  ),

  calfRaise: m({}, { hip: [48, 46] }, 'dumbbell', 800),
  plank: m(
    { hip: [45, 83], torso: 103, armN: [0, 90], armF: [0, 90], legN: [-77, -77], legF: [-77, -77] },
    { hip: [45, 82], torso: 102, armN: [0, 90], armF: [0, 90], legN: [-76, -76], legF: [-76, -76] },
    'none',
    1600,
  ),

  sidePlank: m(
    { hip: [45, 83], torso: 103, armN: [0, 90], armF: [170, 170], legN: [-77, -77], legF: [-77, -77] },
    { hip: [45, 79], torso: 100, armN: [0, 90], armF: [180, 180], legN: [-73, -73], legF: [-73, -73] },
    'none',
    1400,
  ),

  pushup: m(
    { hip: [45, 75], torso: 115, armN: [0, 0], armF: [0, 0], legN: [-65, -65], legF: [-65, -65] },
    { hip: [48, 85], torso: 100, armN: [-90, 39], armF: [-90, 39], legN: [-80, -80], legF: [-80, -80] },
    'none',
    1000,
  ),

  crunch: m(
    { hip: [50, 88], torso: -90, armN: [100, 100], armF: [100, 100], legN: [140, 25], legF: [140, 25] },
    { hip: [50, 88], torso: -125, armN: [120, 120], armF: [120, 120], legN: [140, 25], legF: [140, 25] },
    'none',
    1000,
  ),

  legRaise: m(
    { hip: [50, 63], armN: [180, 180], armF: [180, 180], legN: [0, 0], legF: [0, 0] },
    { hip: [50, 63], armN: [180, 180], armF: [180, 180], legN: [95, 95], legF: [95, 95] },
    'pullBar',
    1100,
  ),

  deadBug: m(
    { hip: [52, 86], torso: -90, armN: [180, 180], armF: [180, 180], legN: [180, 90], legF: [180, 90] },
    { hip: [52, 86], torso: -90, armN: [-95, -95], armF: [180, 180], legN: [180, 90], legF: [95, 95] },
    'none',
    1100,
  ),

  superman: m(
    { hip: [44, 86], torso: 90, armN: [90, 90], armF: [90, 90], legN: [-90, -90], legF: [-90, -90] },
    { hip: [44, 86], torso: 100, armN: [110, 110], armF: [110, 110], legN: [-100, -100], legF: [-100, -100] },
    'none',
    1100,
  ),

  russianTwist: m(
    { hip: [40, 84], torso: 140, armN: [100, 100], armF: [70, 70], legN: [130, 30], legF: [130, 30] },
    { hip: [40, 84], torso: 140, armN: [60, 60], armF: [30, 30], legN: [130, 30], legF: [130, 30] },
    'ball',
    700,
  ),
  swing: m(
    { hip: [36, 58], torso: 120, armN: [-30, -30], armF: [-30, -30], legN: [40, 0], legF: [40, 0] },
    { hip: [48, 52], torso: 184, armN: [95, 95], armF: [95, 95] },
    'kettlebell',
    800,
  ),
  thruster: m(
    { hip: [35, 70], torso: 150, armN: [30, 170], armF: [30, 170], legN: [80, -20], legF: [80, -20] },
    { armN: [178, 178], armF: [178, 178] },
    'kettlebell',
    1000,
  ),
  slam: m(
    { armN: [175, 175], armF: [175, 175], hip: [48, 50] },
    { hip: [40, 62], torso: 130, armN: [20, 20], armF: [20, 20], legN: [60, -10], legF: [60, -10] },
    'ball',
    700,
  ),
  jump: m(
    { hip: [40, 66], torso: 150, armN: [-60, -60], armF: [-60, -60], legN: [70, -20], legF: [70, -20] },
    { hip: [48, 40], armN: [170, 170], armF: [170, 170], legN: [-5, -5], legF: [-5, -5] },
    'none',
    600,
  ),
  burpee: m(
    { hip: [45, 75], torso: 115, armN: [0, 0], armF: [0, 0], legN: [-65, -65], legF: [-65, -65] },
    { hip: [48, 42], armN: [175, 175], armF: [175, 175], legN: [-5, -5], legF: [-5, -5] },
    'none',
    800,
  ),

  mountainClimber: m(
    { hip: [45, 75], torso: 115, armN: [0, 0], armF: [0, 0], legN: [70, -60], legF: [-65, -65] },
    { hip: [45, 75], torso: 115, armN: [0, 0], armF: [0, 0], legN: [-65, -65], legF: [70, -60] },
    'none',
    450,
  ),

  ropeJump: m(
    { armN: [-20, 40], armF: [-20, 40], legN: [0, 10], legF: [0, 10] },
    { hip: [48, 47], armN: [-20, 60], armF: [-20, 60], legN: [0, 5], legF: [0, 5] },
    'rope',
    350,
  ),
  // --- Bevægelighed ---
  stretch: m(
    { legN: [60, 0], legF: [-30, -90], hip: [46, 60] },
    { legN: [70, 0], legF: [-40, -90], hip: [44, 64], torso: 190, armN: [170, 170], armF: [170, 170] },
    'none',
    2000,
  ),
  hamstringStretch: m(
    { hip: [40, 86], torso: 170, armN: [60, 60], armF: [60, 60], legN: [90, 90], legF: [90, 90] },
    { hip: [40, 86], torso: 120, armN: [90, 90], armF: [90, 90], legN: [90, 90], legF: [90, 90] },
    'none',
    2000,
  ),
  catCow: m(
    { hip: [36, 72], torso: 105, armN: [0, 0], armF: [0, 0], legN: [0, -90], legF: [0, -90] },
    { hip: [36, 72], torso: 113, armN: [0, 0], armF: [0, 0], legN: [0, -90], legF: [0, -90] },
    'none',
    1800,
  ),

  childsPose: m(
    { hip: [36, 72], torso: 109, armN: [0, 0], armF: [0, 0], legN: [0, -90], legF: [0, -90] },
    { hip: [28, 78], torso: 80, armN: [95, 90], armF: [95, 90], legN: [60, -90], legF: [60, -90] },
    'none',
    2000,
  ),

  downwardDog: m(
    { hip: [40, 52], torso: 43, armN: [43, 43], armF: [43, 43], legN: [-15, -15], legF: [-15, -15] },
    { hip: [40, 50], torso: 45, armN: [45, 45], armF: [45, 45], legN: [-12, -22], legF: [-12, -22] },
    'none',
    2000,
  ),

  // --- Udholdenhed ---
  walk: m(
    { armN: [-20, -10], armF: [20, 30], legN: [20, 5], legF: [-20, -10] },
    { armN: [20, 30], armF: [-20, -10], legN: [-20, -10], legF: [20, 5] },
    'none',
    700,
  ),
  run: m(
    { hip: [48, 50], torso: 170, armN: [-40, 40], armF: [40, 140], legN: [50, -10], legF: [-30, -90] },
    { hip: [48, 52], torso: 170, armN: [40, 140], armF: [-40, 40], legN: [-30, -90], legF: [50, -10] },
    'none',
    380,
  ),
  hike: m(
    { hip: [46, 52], torso: 168, armN: [-20, 10], armF: [30, 60], legN: [30, 0], legF: [-20, -15] },
    { hip: [50, 50], torso: 168, armN: [30, 60], armF: [-20, 10], legN: [-20, -15], legF: [30, 0] },
    'none',
    800,
  ),
  cycle: m(
    { hip: [42, 46], torso: 128, armN: [80, 80], armF: [80, 80], legN: [110, 10], legF: [40, -10] },
    { hip: [42, 46], torso: 128, armN: [80, 80], armF: [80, 80], legN: [40, -10], legF: [110, 10] },
    'bike',
    500,
  ),
  swim: m(
    { hip: [38, 68], torso: 92, armN: [100, 90], armF: [-20, -40], legN: [-85, -80], legF: [-95, -100] },
    { hip: [38, 68], torso: 92, armN: [-20, -40], armF: [100, 90], legN: [-95, -100], legF: [-85, -80] },
    'water',
    800,
  ),

  rowing: m(
    { hip: [40, 80], torso: 145, armN: [80, 80], armF: [80, 80], legN: [140, 10], legF: [140, 10] },
    { hip: [30, 80], torso: 200, armN: [-20, 80], armF: [-20, 80], legN: [92, 92], legF: [92, 92] },
    'none',
    900,
  ),
  // --- Kampsport ---
  box: m(
    { torso: 172, armN: [30, 160], armF: [40, 165], legN: [15, 0], legF: [-15, 0] },
    { torso: 165, armN: [90, 90], armF: [40, 165], legN: [15, 0], legF: [-15, 0] },
    'none',
    400,
  ),
  // --- Boldspil og ketsjersport ---
  racket: m(
    { torso: 186, armN: [-20, 30], armF: [-120, -60], legN: [20, 0], legF: [-20, 0] },
    { torso: 170, armN: [-20, 30], armF: [110, 140], legN: [20, 0], legF: [-20, -10] },
    'racket',
    700,
    true,
  ),
  serve: m(
    { torso: 192, armN: [170, 170], armF: [-150, 140], legN: [10, 0], legF: [-15, 0] },
    { torso: 170, armN: [20, 20], armF: [160, 160], legN: [20, 0], legF: [-20, -30] },
    'racket',
    800,
    true,
  ),
  kick: m(
    { armN: [30, 40], armF: [-30, -20], legN: [-40, -60], legF: [10, 0] },
    { torso: 172, armN: [-30, -20], armF: [30, 40], legN: [70, 80], legF: [10, 0] },
    'none',
    700,
  ),
  shoot: m(
    { hip: [46, 60], torso: 175, armN: [60, 170], armF: [60, 170], legN: [50, -20], legF: [50, -20] },
    { hip: [48, 46], torso: 182, armN: [160, 165], armF: [150, 160], legN: [-5, -5], legF: [-5, -5] },
    'ball',
    800,
  ),
  throwBall: m(
    { torso: 190, armN: [60, 60], armF: [-120, 170], legN: [25, 0], legF: [-20, 0] },
    { torso: 165, armN: [-20, -20], armF: [140, 120], legN: [30, 0], legF: [-30, -40] },
    'ball',
    700,
    true,
  ),
  volley: m(
    { hip: [46, 58], armN: [40, 50], armF: [40, 50], legN: [40, -10], legF: [40, -10] },
    { hip: [48, 48], armN: [165, 160], armF: [165, 160], legN: [0, 0], legF: [0, 0] },
    'ball',
    800,
  ),
  golf: m(
    { torso: 160, armN: [-150, -160], armF: [-140, -150], legN: [15, 0], legF: [-15, 0] },
    { torso: 165, armN: [140, 170], armF: [130, 160], legN: [15, 0], legF: [-15, 0] },
    'club',
    1200,
  ),
  dance: m(
    { torso: 175, armN: [150, 170], armF: [-30, -60], legN: [20, -10], legF: [-10, 0] },
    { torso: 185, armN: [-30, -60], armF: [150, 170], legN: [-10, 0], legF: [30, -20] },
    'none',
    600,
  ),
} satisfies Record<string, Motion>;

export type MotionId = keyof typeof MOTIONS;
