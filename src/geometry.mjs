// Where everything stands on the scroll. The painter and the moving parts share it, so they always meet.
export const W = 1000, H = 4540;
export const Y = { threshold: 0, r1: 850, r2: 1140, r3: 1430, place: 1720, talk: 2230, t1: 2720, t2: 3010, lake: 3300, m1: 3850, horizon: 4140, end: H };
const ROW = 290, CUT = 580;

const pair = (left, right, y) => ({ [left]: [0, y, CUT, ROW], [right]: [CUT, y, W - CUT, ROW] });
/** Every tile as [x, y, width, height], in reading order. */
export const TILES = {
  threshold: [0, Y.threshold, W, Y.r1],
  ...pair('pilgrim-ios', 'pilgrim-android', Y.r1),
  ...pair('open-pilgrimages', 'pilgrim-landing', Y.r2),
  ...pair('pilgrim-viewer', 'pilgrim-obsidian', Y.r3),
  place: [0, Y.place, W, Y.talk - Y.place],
  talk: [0, Y.talk, W, Y.t1 - Y.talk],
  ...pair('talk-cli', 'pilgrim-podcast', Y.t1),
  ...pair('circle', 'walktalkmeditate', Y.t2),
  lake: [0, Y.lake, W, Y.m1 - Y.lake],
  'meditate-cli': [0, Y.m1, W / 2, ROW],
  pulse: [W / 2, Y.m1, W / 2, ROW],
  horizon: [0, Y.horizon, W, H - Y.horizon],
};

export function catmull(pts, seg) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    for (let j = 0; j < seg; j++) {
      const t = j / seg, a = t * t, b = a * t;
      out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * a + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * b)));
    }
  }
  return [...out, pts.at(-1)];
}

/** The footpath: from the gate to the bridge, from the bridge to the lake, and away over the hills. */
export const PATHS = [
  { pts: catmull([[508, 716], [500, 770], [440, 850], [452, 940], [548, 1020], [556, 1110], [494, 1190], [486, 1290], [540, 1380], [560, 1470], [468, 1560], [420, 1650], [330, 1745], [230, 1850], [170, 1960], [180, 2070], [250, 2170], [232, 2290], [190, 2420], [196, 2540], [262, 2590]], 24), from: 19, to: 27 },
  { pts: catmull([[690, 2590], [712, 2670], [580, 2740], [452, 2830], [462, 2930], [548, 3010], [556, 3100], [468, 3180], [462, 3270], [560, 3345], [640, 3400]], 24), from: 25, to: 19 },
  { pts: catmull([[300, 4552], [380, 4495], [520, 4470], [600, 4430], [585, 4396], [640, 4376]], 24), from: 30, to: 7 },
];
export const RIVER = catmull([[560, 2145], [690, 2205], [815, 2265], [800, 2335], [680, 2400], [540, 2470], [466, 2560], [400, 2640], [230, 2690], [-70, 2716]], 20);

export const MOON = { x: 765, y: 168, r: 70 };
export const GATE = { x: 508, y: 742, h: 190 };
export const FALL = { x: 545, top: 1872, foot: 2122 };
export const DUCK = { x: 388, y: 2134 };
export const BRIDGE = { x0: 290, x1: 660, y: 2592, rise: 74 };
export const REFLECTION = { x: 500, y: 3588, r: 66 };
export const SHORE = Y.lake + 128;
export const ISLAND = { x: 846, y: 3774 };
export const SEA = { top: 1850, foot: 2062 };
/** Lights that burn at night: [x, y, size]. */
export const LAMPS = { gate: [[424, 700, 15], [592, 700, 15]], bridge: [[318, 2542, 13], [632, 2542, 13]], lake: [[716, 3752, 15]] };
/** Houses of the town scene: [x, foot, width, height, roof]. */
export const HOUSES = [[452, 2046, 74, 46, 'slate'], [540, 2030, 66, 52, 'rust'], [700, 2028, 80, 50, 'slate'], [792, 2040, 70, 44, 'rust'], [880, 2030, 84, 54, 'slate'], [500, 2092, 88, 56, 'rust'], [742, 2090, 92, 58, 'slate'], [846, 2098, 80, 50, 'rust'], [936, 2088, 76, 52, 'slate']];
export const TOWER = { x: 622, y: 2068, w: 46, h: 172 };
/** Where the wishes hang: [x, y] of the string's top. */
export const WISHES = [[906, 2414], [92, 2412], [806, 2432]];
