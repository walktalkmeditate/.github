/* Paints the whole scroll as one picture with Pilgrim's brush. Everything that moves is laid over it later. */
import * as G from '/src/geometry.mjs';

const { W, H, mix, clamp, ss, fbm, noise, rng, PIG: P } = Emaki, X = Scenes.kit, K = Compose.kit, { lerp } = K, { Y } = G;

const NIGHT_PAPER = { winter: [0.175, 0.235, 0.365], spring: [0.215, 0.215, 0.355], summer: [0.13, 0.235, 0.315], autumn: [0.225, 0.2, 0.3] };
const CREST = { winter: [0.6, 0.69, 0.84], spring: [0.68, 0.63, 0.82], summer: [0.44, 0.68, 0.72], autumn: [0.76, 0.6, 0.62] };
/* What the broadleaf trees wear. In winter only the pines stand. */
const LEAVES = { spring: P.rose, summer: lerp(P.moss, P.mizu, 0.25), autumn: lerp(P.rust, P.ochre, 0.3) };
const BLOOM = { spring: [0.88, 0.68, 0.8], summer: [0.36, 0.6, 0.53], autumn: [0.82, 0.44, 0.3] };
const GLOW = { winter: P.ochre, spring: P.rose, summer: P.ochre, autumn: P.rust };

export function paintScroll({ night, sky, scene, freshPrints }) {
  const { season } = sky, winter = season === 'winter';
  const p = X.begin({ id: 12, doy: sky.dayOfYear, sun: night ? -24 : 8, temp: sky.warmth, turning: night ? P.plum : GLOW[season], walks: [] }, {
    hz: 0.12, skyH: 0.42, y2: 0.315, left: true, nosign: true, glow: night ? 0.9 : 0.85, stars: 1.1,
    moon: { x: G.MOON.x / W, y: G.MOON.y / H, r: G.MOON.r / W, pale: 1 },
  });
  const r = rng(41), g = p.g;
  if (night) {
    const dark = NIGHT_PAPER[season];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const f = ss(260, 620, y + (fbm(x * 0.004, y * 0.01, 3) - 0.5) * 160);
      if (f > 0) p.lift(y * W + x, f, dark);
    }
    p.m.paper = p.spec.paper = dark;
  }
  const pig = night ? P.indigo : p.spec.pig, pig2 = night ? lerp(P.indigo, P.sumi, 0.4) : p.spec.pig2, tone = night ? 1.25 : 1;
  const mist = (y, h, a, seed) => X.mist(p, y, h, a, seed);

  function hill(o) {
    const top = p.ridge({ pig, pig2, sharp: 1.1, mist: 1, ...o, snow: winter ? o.snow ?? 0.7 : 0, tone: o.tone * tone });
    if (night) moonlight(o, top);
    return top;
  }
  // At night the moon, off to the right, catches the crests.
  function moonlight(o, crest) {
    const top = (x) => { const t = crest(x); return Number.isNaN(t) ? o.base : t; }; // the brush has no height at a hill's very edge
    for (let x = Math.max(0, (o.cx - o.w) | 0); x < Math.min(W, o.cx + o.w); x++) {
      const t = top(x), slope = (top(Math.min(W - 1, x + 9)) - top(Math.max(0, x - 9))) / 18, high = clamp((o.base - t) / (o.h * 0.7)), reach = 7 + o.h * 0.16;
      for (let y = Math.max(0, t | 0); y < Math.min(H, t + reach * 3); y++) {
        const v = y - t, lit = Math.exp(-v / reach) * (0.35 + 0.65 * ss(-0.5, 0.5, slope)) * (0.45 + 0.8 * noise(x * 0.06 + o.seed, v * 0.05)) * high;
        p.lift(y * W + x, clamp(lit * 0.62), CREST[season]);
      }
    }
  }

  const pines = (x, y, s, n, lean = 0) => X.islet(p, x, y, s, rng(x * 7 + y), n, lean);
  // The same spot holds pines in winter and a tree in leaf the rest of the year.
  function tree(x, y, s, n, lean) {
    if (winter) return pines(x, y, s, n, lean);
    const h = 128 * s;
    hill({ cx: x, w: 74 * s, h: 15 * s, base: y + 6 * s, seed: x * 0.01 + y * 0.007, tone: 0.8, sharp: 0.1, rough: 2, mist: 0.8 });
    p.blossom(x, y, h, rng(x * 3 + y), night ? 1.3 : 0.85, night ? lerp(LEAVES[season], P.sumi, 0.25) : LEAVES[season]);
    if (night) for (let i = 0, f = rng(x + y); i < 330 * s; i++) K.dot(p, x + (f() + f() - 1) * h * 0.66, y - h * (0.92 + (f() + f() - 1) * 0.36), 0.7 + f() * 2.1 * s, 0.25 + f() * 0.45, BLOOM[season]);
    return undefined;
  }

  function moon() {
    const { x: mx, y: my, r: R } = G.MOON, lit = -Math.cos(2 * Math.PI * sky.phase), side = sky.phase < 0.5 ? -1 : 1;
    for (let y = my - R - 2; y < my + R + 2; y++) for (let x = Math.floor(mx - R - 2); x < mx + R + 2; x++) {
      const v = (y - my) / R, u = ((x - mx) / R) * side;
      if (u * u + v * v > 1.02) continue;
      const edge = lit * Math.sqrt(Math.max(0, 1 - v * v));
      p.ink(y * W + x, ss(edge - 0.1, edge + 0.12, u) * (night ? 1.35 : 0.42), p.spec.sky.pig);
    }
  }

  function threshold() {
    hill({ cx: 170, w: 420, h: 150, base: 560, seed: 3.4, tone: 0.3 });
    hill({ cx: 860, w: 460, h: 215, base: 575, seed: 9.2, tone: 0.34, sharp: 1.5 });
    mist(560, 34, 0.55, 2);
    hill({ cx: 60, w: 380, h: 190, base: 690, seed: 15.1, tone: 0.55, sharp: 1.5 });
    hill({ cx: 985, w: 350, h: 175, base: 715, seed: 21.7, tone: 0.62, sharp: 1.4 });
    mist(705, 30, 0.6, 5);
    hill({ cx: 505, w: 420, h: 40, base: 752, seed: 33, tone: 0.5, sharp: 0.1, rough: 2, mist: 0.7, snow: 0.3 });
    if (!winter) { tree(196, 746, 0.95, 1); tree(850, 758, 0.75, 1); }
  }

  function row(y, seed) {
    hill({ cx: 60, w: 330, h: 74, base: y + 268, seed, tone: 0.5, sharp: 0.7 });
    hill({ cx: 960, w: 330, h: 82, base: y + 278, seed: seed + 4.4, tone: 0.52, sharp: 0.7 });
  }
  function stations() {
    row(Y.r1, 41); tree(318, Y.r1 + 270, 0.42, 2); pines(700, Y.r1 + 276, 0.4, 2);
    row(Y.r2, 57); pines(290, Y.r2 + 268, 0.4, 1); tree(668, Y.r2 + 272, 0.42, 3);
    row(Y.r3, 71); tree(716, Y.r3 + 268, 0.4, 2);
    row(Y.t1, 121); pines(300, Y.t1 + 276, 0.4, 2); tree(690, Y.t1 + 278, 0.42, 2);
    row(Y.t2, 133); tree(322, Y.t2 + 270, 0.42, 3);
  }

  // Every place has the same pool, where the river begins and the duck sits.
  function pool() {
    const foot = G.FALL.foot;
    X.flow(p, [[330, foot + 18, 26], [430, foot + 26, 62], [560, foot + 24, 78], [680, foot + 16, 40]], { flat: 2.6 });
    p.veil(G.FALL.x, foot + 2, 86, 20, scene === 'falls' ? 0.8 : 0.2);
  }
  const perch = () => hill({ cx: 372, w: 74, h: 17, base: G.FALL.foot + 21, seed: 5.5, tone: 1, sharp: 0.1, rough: 2, mist: 0.6, snow: 0 });

  const PLACES = {
    falls() {
      const f = G.FALL;
      const flat = (u) => clamp(0.62 / Math.max(0.12, Math.pow(1 - Math.pow(Math.abs(u * 2 - 1), 1.25), 1.4)), 0, 3.4) * (1 - 0.26 * Math.exp(-Math.pow((u - 0.5) / 0.035, 2)));
      hill({ cx: f.x, w: 640, h: 560, base: f.foot + 6, seed: 81.3, tone: 0.8, prof: flat, mist: 0.75, snow: 0.35 });
      hill({ cx: 1010, w: 330, h: 300, base: f.foot + 40, seed: 88.9, tone: 0.98, sharp: 1.6 });
      hill({ cx: 0, w: 230, h: 170, base: f.foot + 30, seed: 92.2, tone: 0.75, sharp: 1.3 });
      for (let y = f.top - 4; y < f.foot + 16; y++) {
        const q = clamp((y - f.top) / (f.foot - f.top)), w = mix(25, 44, Math.pow(q, 0.7)) + (noise(y * 0.05, 3) - 0.5) * 7;
        for (let x = f.x - 80; x < f.x + 80; x++) {
          const d = Math.abs(x - f.x + (noise(y * 0.012, 9) - 0.5) * 10) - w, a = (1 - ss(-3, 3, d)) * ss(0, 16, y - f.top - Math.pow((x - f.x) / 9, 2));
          if (a <= 0) continue;
          p.lift(y * W + x, a * 0.96, night ? [0.66, 0.74, 0.86] : [0.955, 0.965, 0.962]);
          p.ink(y * W + x, a * ss(0.5, 0.8, fbm(x * 0.12, y * 0.008, 3)) * 0.34, night ? P.indigo : p.spec.water);
        }
      }
    },
    forest() {
      hill({ cx: 300, w: 520, h: 120, base: 1960, seed: 201, tone: 0.32 });
      hill({ cx: 820, w: 480, h: 150, base: 1970, seed: 207, tone: 0.36 });
      const wood = rng(611), clear = (x, y) => G.PATHS[0].pts.every(([a, b]) => Math.abs(b - y) > 60 || Math.abs(a - x) > 46);
      for (const [foot, count, tall, ink] of [[1985, 15, 130, 0.55], [2040, 12, 185, 0.85], [2098, 9, 250, 1.25]]) {
        for (let i = 0; i < count; i++) {
          const x = ((i + 0.5 + (wood() - 0.5) * 0.7) / count) * W, y = foot + (wood() - 0.5) * 24, h = tall * (0.8 + wood() * 0.4);
          const openWater = foot > 2050 && x > 320 && x < 720;
          if (openWater || !clear(x, y)) continue;
          p.pine(g, x, y, h, wood, (wood() - 0.5) * 0.12);
          p.press(p.spec.leaf, ink * tone, [x - h, y - h * 1.3, x + h, y + 10], 0.4);
        }
        mist(foot + 16, 20, 0.5, foot);
      }
    },
    coast() {
      const { top, foot } = G.SEA, water = night ? P.indigo : p.spec.water;
      const beach = (x) => foot - 40 * ss(520, 1000, x) + 34 * ss(420, 120, x) + (fbm(x * 0.008, 4, 3) - 0.5) * 30;
      hill({ cx: 760, w: 170, h: 46, base: top + 8, seed: 221, tone: 0.34 });
      hill({ cx: 980, w: 150, h: 30, base: top + 8, seed: 226, tone: 0.28 });
      for (let y = top; y < foot + 40; y++) for (let x = 0; x < W; x++) {
        const v = beach(x) - y, a = ss(-3, 5, v) * ss(-1, 2, y - top), d = (y - top) / (foot - top);
        if (a <= 0) continue;
        p.lift(y * W + x, a, p.spec.paper);
        p.ink(y * W + x, a * (mix(0.52, 0.2, d) * (0.85 + 0.3 * noise(x * 0.006, y * 0.09)) + ss(0.6, 0.78, fbm(x * 0.005, y * 0.15, 3)) * 0.22) * ss(0, 26, v + 6) * (night ? 1.7 : 1), water);
      }
      hill({ cx: 90, w: 330, h: 190, base: foot + 14, seed: 231, tone: 0.8, sharp: 1.4 });
      hill({ cx: 1010, w: 250, h: 96, base: foot + 60, seed: 236, tone: 0.75, sharp: 1.1 });
      mist(top - 10, 20, 0.7, 8);
    },
    town() {
      hill({ cx: 330, w: 460, h: 150, base: 2010, seed: 241, tone: 0.36 });
      hill({ cx: 830, w: 470, h: 180, base: 2010, seed: 246, tone: 0.4 });
      mist(2010, 24, 0.5, 6);
      const wall = night ? [0.4, 0.46, 0.6] : [0.955, 0.94, 0.9], roofs = { slate: lerp(P.slate, P.indigo, 0.5), rust: lerp(P.rust, P.sumi, 0.15) };
      const shape = (pts) => { g.globalAlpha = 1; g.beginPath(); pts.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.closePath(); };
      const build = (x, foot, w, h, roof, peak) => {
        const b = [x - w, foot - h - peak - 30, x + w, foot + 12], a = x - w / 2, c = x + w / 2, eave = w * 0.12, body = [[a, foot], [a, foot - h], [c, foot - h], [c, foot]];
        shape(body); g.fill(); X.wipe(p, wall, 0.97, b);
        X.brush(g, [[a, foot], [a, foot - h]], 2, 1.6); X.brush(g, [[c, foot], [c, foot - h]], 2.4, 1.8); X.brush(g, [[a, foot], [c, foot]], 1.8, 1.8); p.press(P.sumi, 1.05 * tone, b, 0.3);
        const top = [[a - eave, foot - h], [x - w * 0.16, foot - h - peak], [x + w * 0.16, foot - h - peak], [c + eave, foot - h]];
        shape(top); g.fill(); X.wipe(p, wall, 0.95, b); shape(top); g.fill(); p.press(roofs[roof], 1.1 * tone, b, 0.4);
        for (const k of [-0.24, 0.2]) g.fillRect(x + k * w, foot - h * 0.62, w * 0.12, h * 0.3);
        p.press(P.sumi, 1.3, b, 0.2);
      };
      const { x, y, w, h } = G.TOWER;
      G.HOUSES.slice(0, 5).forEach(([hx, foot, hw, hh, roof]) => build(hx, foot, hw, hh, roof, 22));
      build(x, y, w, h, 'slate', 62);
      G.HOUSES.slice(5).forEach(([hx, foot, hw, hh, roof]) => build(hx, foot, hw, hh, roof, 26));
      mist(2106, 14, 0.6, 7);
    },
  };

  function bridge() {
    X.flow(p, G.RIVER.map(([x, y], i) => [x, y, mix(24, 58, Math.pow(i / (G.RIVER.length - 1), 1.1))]));
    mist(2215, 24, 0.5, 9);
    tree(120, 2560, 1.0, 2); tree(880, 2556, 1.0, 2, 0.05); pines(948, 2604, 0.7, 1);
    hill({ cx: 170, w: 260, h: 44, base: 2632, seed: 101, tone: 0.8, sharp: 0.2, rough: 1.8, mist: 0.7, snow: 0.2 });
    hill({ cx: 800, w: 280, h: 46, base: 2628, seed: 107, tone: 0.8, sharp: 0.2, rough: 1.8, mist: 0.7, snow: 0.2 });
    const { x0, x1, y, rise } = G.BRIDGE, arch = (x, up = 0) => y - up - rise * (1 - Math.pow((x - (x0 + x1) / 2) / ((x1 - x0) / 2), 2));
    const rail = (up) => Array.from({ length: 41 }, (_, i) => { const x = mix(x0, x1, i / 40); return [x, arch(x, up)]; });
    const b = [x0 - 30, y - rise - 90, x1 + 30, y + 60];
    X.brush(g, rail(0), 11, 11, 3); p.press(P.rust, 1.15, b, 0.3);
    X.brush(g, rail(-7), 3, 3); X.brush(g, rail(27), 3.4, 3.4);
    for (let i = 0; i <= 8; i++) { const x = mix(x0, x1, i / 8); X.brush(g, [[x, arch(x)], [x, arch(x, 33)]], 4.4, 3.6); }
    for (const x of [x0 + 86, x1 - 86]) X.brush(g, [[x, arch(x, -6)], [x, y + 34]], 8, 7);
    p.press(P.sumi, night ? 1.9 : 1.15, b, 0.25);
  }

  function lake() {
    const top = G.SHORE, foot = Y.horizon - 6;
    hill({ cx: 90, w: 345, h: 112, base: top + 6, seed: 131, tone: 0.46 });
    hill({ cx: 925, w: 350, h: 134, base: top + 6, seed: 137, tone: 0.5, sharp: 1.4 });
    const water = night ? P.indigo : lerp(P.mizu, P.indigo, 0.55), shore = p.buf.slice((top - 170) * W * 3, top * W * 3), base = p.spec.paper;
    for (let y = top - 2; y < foot + 30; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, a = ss(-2, 3, y - top) * (1 - ss(foot - 40, foot + 24, y + (fbm(x * 0.008, y * 0.03, 3) - 0.5) * 70)), d = (y - top) / (foot - top);
      if (a <= 0) continue;
      p.lift(i, a, base);
      if (y >= top && y - top < 168) {
        const sx = clamp((x + (fbm(x * 0.012, y * 0.3, 2) - 0.5) * 26) | 0, 0, W - 1), from = ((169 - (y - top)) * W + sx) * 3, al = 0.5 * Math.pow(1 - (y - top) / 168, 1.2);
        for (let c = 0; c < 3; c++) p.buf[i * 3 + c] = mix(p.buf[i * 3 + c], shore[from + c], al * a);
      }
      p.ink(i, a * ((night ? 0.3 : 0.16) + (night ? 0.5 : 0.36) * Math.sin(Math.PI * clamp(d * 0.9 + 0.12)) * (0.86 + 0.28 * noise(x * 0.006, y * 0.07)) + ss(0.6, 0.78, fbm(x * 0.005, y * 0.15, 3)) * 0.2), water);
    }
    const { x: px, y: py, r: R } = G.REFLECTION;
    for (let y = py - R; y <= py + R; y++) {
      const w = Math.sqrt(R * R - (y - py) ** 2) + (noise(3, y * 0.35) - 0.5) * 16 * (0.35 + Math.abs(y - py) / R);
      for (let x = Math.floor(px - w - 6); x < px + w + 6; x++) p.lift(y * W + x, (1 - ss(w - 3, w + 2, Math.abs(x - px + (noise(y * 0.2, 7) - 0.5) * 8))) * (night ? 0.86 : 0.7) * (0.82 + 0.25 * noise(x * 0.02, y * 0.35)), night ? [0.93, 0.92, 0.86] : [0.985, 0.96, 0.9]);
    }
    hill({ cx: G.ISLAND.x, w: 170, h: 26, base: G.ISLAND.y, seed: 143, tone: 1, sharp: 0.1, rough: 2, mist: 0.6, snow: 0.2 });
    pines(905, 3760, 0.85, 2, 0.06);
  }

  function horizon() {
    const glow = Y.horizon + 118, warm = night ? lerp(P.rose, P.rust, 0.35) : lerp(P.ochre, P.rose, 0.35);
    for (let y = Y.horizon - 60; y < H; y++) for (let x = 0; x < W; x++) {
      const e = Math.exp(-Math.pow((y + (fbm(x * 0.003, y * 0.012, 4) - 0.5) * 90 - glow) / 62, 2));
      if (night) p.lift(y * W + x, e * 0.72, [0.93, 0.72, 0.62]);
      p.ink(y * W + x, e * (night ? 0.18 : 0.5), warm);
    }
    hill({ cx: 250, w: 420, h: 86, base: Y.horizon + 208, seed: 151, tone: 0.42 });
    hill({ cx: 800, w: 430, h: 118, base: Y.horizon + 214, seed: 157, tone: 0.48, sharp: 1.3 });
    mist(Y.horizon + 232, 26, 0.5, 13);
    hill({ cx: 1000, w: 330, h: 70, base: H - 24, seed: 163, tone: 0.85, sharp: 0.6 });
    tree(120, H - 44, 1.1, 3, -0.04);
  }

  /* A soft tread that is always there, old prints fading into it, and the week's walks pressed fresh from the gate on. */
  function footpath() {
    const cold = night ? lerp(P.indigo, P.sumi, 0.5) : winter ? lerp(P.indigo, P.slate, 0.4) : lerp(lerp(P.ochre, P.sumi, 0.45), P.rust, 0.3);
    let pressed = 0;
    for (const { pts, from, to } of G.PATHS) {
      const ys = pts.map((q) => q[1]), y0 = Math.max(0, Math.floor(Math.min(...ys)) - 60), y1 = Math.min(H, Math.max(...ys) + 60), R = Math.max(from, to) * 2.1;
      const near = new Float32Array(W * Math.ceil(y1 - y0 + 1)).fill(9);
      pts.forEach(([x, y], i) => {
        const w = mix(from, to, i / (pts.length - 1));
        for (let v = Math.max(y0, (y - R) | 0); v < Math.min(y1, y + R); v++) for (let u = Math.max(0, (x - R) | 0); u < Math.min(W, x + R); u++) {
          const q = (v - y0) * W + u, d = Math.hypot(u - x, (v - y) * 1.35) / w;
          if (d < near[q]) near[q] = d;
        }
      });
      near.forEach((d, q) => {
        if (d >= 2) return;
        const x = q % W, y = ((q / W) | 0) + y0;
        p.ink(y * W + x, 0.17 * Math.exp(-d * d * 1.6) * (0.5 + fbm(x * 0.03, y * 0.06, 3)) * (night ? 1.7 : 1), cold);
      });
      const prints = [[], []];
      let since = 0, foot = 1;
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [x, y] = pts[i], len = Math.hypot(x - ax, y - ay), w = mix(from, to, i / pts.length);
        since += len;
        if (since < w * 0.82) continue;
        since = 0; foot = -foot;
        const nx = -(y - ay) / len, ny = (x - ax) / len;
        prints[pressed++ < freshPrints ? 0 : 1].push([x + nx * foot * w * 0.3, y + ny * foot * w * 0.22, w * 0.15, w * 0.26, Math.atan2(y - ay, x - ax) + Math.PI / 2]);
      }
      prints.forEach((set, old) => {
        for (const print of set) { g.globalAlpha = 0.7 + 0.3 * r(); g.beginPath(); g.ellipse(...print, 0, 7); g.fill(); }
        p.press(cold, (night ? 1.15 : 0.62) * (old ? 0.42 : 1.25), [0, y0, W, y1], 0.3);
      });
    }
  }

  moon(); threshold(); stations();
  PLACES[scene](); pool(); bridge(); perch();
  lake(); horizon(); footpath();
  X.gateIn(p, G.GATE.x, G.GATE.y, G.GATE.h, 1);
  X.gateIn(p, 640, 4382, 42, 0.95);
  if (night) for (const [x, y, s] of Object.values(G.LAMPS).flat()) K.lantern(p, x, y, s);
  return p;
}
