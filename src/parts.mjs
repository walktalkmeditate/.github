// The moving parts. Each returns { css, svg }; a tile lays them over its slice of the painting.
// Randomness is seeded by name, so the same day always draws the same page.
import fs from 'node:fs';
import vm from 'node:vm';
import { daysBetween } from './calendar.mjs';

const asset = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const KANJI = JSON.parse(asset('fonts/kanji.json'));
const TURN = 2 * Math.PI;

export const f1 = (n) => +n.toFixed(1);
export const lerp = (a, b, t) => a + (b - a) * t;
export const times = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
export function rnd(key) {
  let s = [...String(key)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Seals */

// Ink dries: wet this fortnight, set this season, then slowly fading.
const INK = [
  { until: 14, day: '#c2331d', night: '#ee6a4c', strength: 1, wet: true },
  { until: 60, day: '#bd4632', night: '#dc7259', strength: 0.88 },
  { until: 120, day: '#b8614f', night: '#c88576', strength: 0.7 },
  { until: Infinity, day: '#a67c72', night: '#a9959a', strength: 0.55 },
];

// A ring for each month a project was tended, from the outside in; a dash for each day of work, heavier for busier days.
function sealMarks({ kanji, days, ink, size }, R) {
  const byMonth = {};
  for (const [d, n] of Object.entries(days)) (byMonth[d.slice(0, 7)] ||= []).push([+d.slice(8), n]);
  const months = Object.keys(byMonth).sort(), gap = Math.min(0.062, 0.36 / Math.max(1, months.length - 1));
  const at = (rad, t) => `${f1(Math.sin(t) * rad)} ${f1(-Math.cos(t) * rad)}`;
  const edge = Array.from({ length: 60 }, (_, i) => { const t = (i / 60) * TURN; return at(R * (0.975 + 0.012 * Math.sin(t * 4 + 1) + 0.01 * Math.sin(t * 6 + 2)), t); });
  let s = `<path d="M${edge.join('L')}Z" fill="none" stroke="${ink}" stroke-width="${f1(R * 0.03)}"/>`;
  months.forEach((m, i) => {
    const rad = R * (0.86 - i * gap), byWidth = {};
    s += `<circle r="${f1(rad)}" fill="none" stroke="${ink}" stroke-width=".5" opacity=".28"/>`;
    for (const [d, n] of byMonth[m]) {
      const w = f1(R * gap * lerp(0.3, 0.68, Math.min(1, Math.log1p(n) / Math.log1p(40))));
      (byWidth[w] ||= []).push(`M${at(rad, ((d - 1) / 31) * TURN + 0.03)}A${f1(rad)} ${f1(rad)} 0 0 1 ${at(rad, (d / 31) * TURN - 0.045)}`);
    }
    for (const [w, ds] of Object.entries(byWidth)) s += `<path d="${ds.join('')}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round"/>`;
  });
  const { d, cx, cy } = KANJI[kanji], k = (R * size) / 1000;
  return `${s}<path d="${d}" transform="scale(${k.toFixed(4)} ${(-k).toFixed(4)}) translate(${-cx} ${-cy})" fill="${ink}"/>`;
}

export function stamp({ kanji, days, today }, x, y, R, night, { delay, afloat = false }) {
  const last = Object.keys(days).sort().at(-1), quiet = last ? daysBetween(last, today) : Infinity, dried = INK.find((i) => quiet <= i.until), ink = night ? dried.night : dried.day, glow = night ? '#ff7a55' : '#d8462c';
  return {
    css: '@keyframes stp{0%{opacity:0;transform:scale(1.45) rotate(-5deg)}55%{opacity:var(--o);transform:scale(.96)}100%{opacity:var(--o);transform:none}}.stp{opacity:var(--o);animation:stp .75s cubic-bezier(.3,.7,.3,1) backwards}@keyframes wet{50%{opacity:.5}}.wet{opacity:.14;animation:wet 7s ease-in-out infinite}',
    svg: `<defs><radialGradient id="wetg"><stop offset=".7" stop-color="${glow}" stop-opacity="0"/><stop offset=".78" stop-color="${glow}" stop-opacity=".6"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient></defs>`
      + `<g class="station" transform="translate(${x} ${y})"><g${afloat ? ' transform="scale(1 .46)"' : ''}>${dried.wet ? `<circle r="${f1(R * 1.28)}" fill="url(#wetg)" class="wet"/>` : ''}`
      + `<g class="stp" style="--o:${dried.strength};animation-delay:${delay}s"><g filter="url(#ink)">${sealMarks({ kanji, days, ink, size: afloat ? 0.8 : 0.64 }, R)}</g></g></g></g>`,
  };
}

/* The pilgrim */

// The brush's own pilgrim, redrawn as moving parts: 100 units tall, feet at 0,0.
export function pilgrim(night) {
  const line = night ? '#141c2c' : '#363a3d', robe = night ? '#cfd8e6' : '#f7f4eb';
  return `<g class="leg"><path d="M-8-12L-10 0" stroke="${line}" stroke-width="6.4" stroke-linecap="round"/></g>`
    + `<g class="leg b"><path d="M8-12L11 0" stroke="${line}" stroke-width="6.4" stroke-linecap="round"/></g>`
    + `<g class="bob"><path d="M-5-74Q-24-40-21-5L17-5Q19-45 8-74Z" fill="${robe}" stroke="${line}" stroke-width="2.8"/>`
    + `<path d="M2-60Q15-46 27-50" fill="none" stroke="${line}" stroke-width="3.8" stroke-linecap="round"/>`
    + `<g class="staff"><path d="M29-92L25 0" stroke="${line}" stroke-width="2.7" stroke-linecap="round"/></g>`
    + `<path d="M-31-70Q-6-86 2-102Q12-86 34-72Q2-63-31-70Z" fill="${night ? '#d23a24' : '#c5281a'}"/></g>`;
}
export const PILGRIM_CSS = '@keyframes bob{50%{transform:translateY(-2.6px)}}.bob{animation:bob .62s ease-in-out infinite}@keyframes leg{from{transform:rotate(15deg)}to{transform:rotate(-15deg)}}.leg{transform-origin:0 -14px;animation:leg .62s ease-in-out infinite alternate}.leg.b{animation-direction:alternate-reverse}@keyframes staff{from{transform:rotate(5deg)}to{transform:rotate(-7deg)}}.staff{transform-origin:28px -50px;animation:staff 1.24s ease-in-out infinite alternate}';
const HAND_LAMP = '<g class="handlamp"><circle cx="30" cy="-38" r="60" fill="url(#lamp)" class="flick"/><rect x="24" y="-46" width="13" height="17" rx="3" fill="#ffdf9a" stroke="#4a2c14" stroke-width="1.6"/></g>';

// Walks a stretch of the painted path. Positions are sampled into keyframes, which every browser plays inside an image.
export function walker(name, night, pts, { tall, seconds, delay = 0, rest = 0.4, lamp = false }) {
  const STEPS = 34, along = [0];
  for (let i = 1; i < pts.length; i++) along.push(along[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const at = (q) => {
    const d = q * along.at(-1);
    let i = 1;
    while (i < along.length - 1 && along[i] < d) i++;
    const k = (d - along[i - 1]) / (along[i] - along[i - 1] || 1);
    return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)];
  };
  let frames = '', facing = 1;
  for (let j = 0; j <= STEPS; j++) {
    const q = j / STEPS, [x, y] = at(q), [ahead] = at(Math.min(1, q + 0.02)), h = lerp(...tall, q) / 100;
    const pose = (side) => `transform:translate(${f1(x)}px,${f1(y)}px) scale(${(h * side).toFixed(3)},${h.toFixed(3)});opacity:${Math.min(1, q / 0.06, (1 - q) / 0.06).toFixed(2)}`;
    const next = Math.abs(ahead - x) > 0.4 ? Math.sign(ahead - x) : facing;
    if (next !== facing && j) frames += `${(q * 100 - 0.3).toFixed(2)}%{${pose(facing)}}`;
    facing = next;
    frames += `${(q * 100).toFixed(2)}%{${pose(facing)}}`;
  }
  const [rx, ry] = at(rest);
  return {
    css: `${PILGRIM_CSS}@keyframes ${name}{${frames}}.${name}{transform:translate(${f1(rx)}px,${f1(ry)}px) scale(${(lerp(...tall, rest) / 100).toFixed(3)});animation:${name} ${seconds}s linear ${delay}s infinite}`,
    svg: `<g class="${name}">${pilgrim(night)}${lamp ? HAND_LAMP : ''}</g>`,
  };
}

/* What the season puts in the air */

const falling = (key, w, h, n, shape, { kind, fill, slow = 1, sway = 90 }) => {
  const r = rnd(kind + key);
  return {
    css: `@keyframes fl{to{transform:translate(var(--x),${h + 24}px) rotate(var(--r))}}.fl{animation:fl linear infinite}`,
    svg: `<g class="${kind}" ${fill}>${times(n, () => {
      const near = Math.pow(r(), 2.2), seconds = ((lerp(30, 13, near) * h) / 700 + 4) * slow, x = f1(r() * w);
      return `<g class="fl" style="--x:${f1((r() - 0.35) * sway)}px;--r:${Math.round((r() - 0.5) * 900)}deg;transform-origin:${x}px -8px;animation-duration:${f1(seconds)}s;animation-delay:-${f1(r() * seconds)}s" opacity="${f1(lerp(0.5, 0.95, r()))}">${shape(x, near, r)}</g>`;
    })}</g>`,
  };
};
function fireflies(key, w, h, n) {
  const r = rnd(`fireflies${key}`);
  return {
    css: '@keyframes ff{0%,100%{opacity:0;transform:none}18%{opacity:.95}34%{opacity:.25}52%{opacity:.9;transform:translate(var(--x),var(--y))}76%{opacity:0}}.ff{opacity:.7;animation:ff ease-in-out infinite}',
    svg: `<g class="fireflies">${times(n, () => `<g class="ff" style="--x:${f1((r() - 0.5) * 60)}px;--y:${f1((r() - 0.5) * 44)}px;animation-duration:${f1(5 + r() * 7)}s;animation-delay:-${f1(r() * 12)}s"><circle cx="${f1(r() * w)}" cy="${f1(h * (0.12 + r() * 0.84))}" r="9" fill="url(#lamp)"/></g>`).replace(/(<circle cx="([^"]+)" cy="([^"]+)" r="9"[^>]*>)/g, '$1<circle cx="$2" cy="$3" r="1.7" fill="#fff2b8"/>')}</g>`,
  };
}
/** @param n how many, on a full-width sheet about 850 tall */
export function air(season, night, key, w, h, n) {
  if (season === 'winter') {
    return falling(key, w, h, n, (x, near) => `<circle cx="${x}" cy="-8" r="${f1(lerp(1.1, 4.2, near))}"/>`, { kind: 'snow', fill: night ? 'fill="#e4ecf8"' : 'fill="#fff" stroke="#a9bdcf" stroke-width=".7" stroke-opacity=".55"' });
  }
  if (season === 'spring') {
    return falling(key, w, h, Math.ceil(n * 0.55), (x, near) => `<ellipse cx="${x}" cy="-8" rx="${f1(lerp(2.4, 5.2, near))}" ry="${f1(lerp(1.4, 2.9, near))}"/>`, { kind: 'petals', fill: `fill="${night ? '#e6bcd2' : '#e58fae'}"`, slow: 1.25, sway: 260 });
  }
  if (season === 'autumn') {
    const colors = night ? ['#c06a44', '#b98a4e', '#94503c'] : ['#b8563a', '#cf8a3a', '#9a4a30'];
    return falling(key, w, h, Math.ceil(n * 0.42), (x, near, r) => { const s = lerp(3, 7, near); return `<path d="M${x} ${f1(-8 - s)}q${f1(s * 0.8)} ${f1(s * 0.7)} 0 ${f1(s * 2)}q${f1(-s * 0.8)} ${f1(-s * 1.3)} 0 ${f1(-s * 2)}" fill="${colors[Math.floor(r() * 3)]}"/>`; }, { kind: 'leaves', fill: '', slow: 1.1, sway: 240 });
  }
  if (night) return fireflies(key, w, h, Math.ceil(n * 0.5));
  return falling(key, w, h, Math.ceil(n * 0.16), (x, near) => `<circle cx="${x}" cy="-8" r="${f1(lerp(1.2, 2.6, near))}"/>`, { kind: 'seeds', fill: 'fill="#fffdf2" stroke="#9fb08c" stroke-width=".8"', slow: 2.4, sway: 420 });
}

export function mist(key, w, ys) {
  const r = rnd(key);
  return {
    css: '@keyframes ms{from{transform:translateX(-70px)}to{transform:translateX(70px)}}.ms{animation:ms 34s ease-in-out infinite alternate}',
    svg: ys.map((y, i) => `<ellipse class="ms" cx="${f1(lerp(0.15, 0.85, r()) * w)}" cy="${y}" rx="${f1(lerp(300, 460, r()))}" ry="${f1(lerp(18, 34, r()))}" fill="url(#mist)" style="animation-delay:-${i * 13}s;animation-duration:${30 + i * 9}s"/>`).join(''),
  };
}

/* Sky */

export const birds = (night, y) => ({
  css: `@keyframes gs{0%{transform:translate(-120px,${y + 40}px)}46%,100%{transform:translate(1140px,${y - 46}px)}}.gs{transform:translate(300px,${y}px);animation:gs 58s linear 3s infinite backwards}@keyframes wing{50%{transform:scaleY(-.75)}}.wing{animation:wing .92s ease-in-out infinite}`,
  svg: `<g class="gs">${times(9, (j) => {
    const i = j - 4, a = Math.abs(i);
    return `<g transform="translate(${-a * 21 - (i > 0 ? 5 : 0)} ${i * 9 + (a % 2) * 2})"><path class="wing" style="animation-delay:-${(a * 0.13).toFixed(2)}s" d="M-9-3Q-4-6 0 0Q4-6 9-3" fill="none" stroke="${night ? '#0c1526' : '#33404c'}" stroke-width="1.9" stroke-linecap="round"/></g>`;
  })}</g>`,
});

export function stars(w, h, n) {
  const r = rnd('stars');
  return {
    css: '@keyframes tw{50%{opacity:.12}}.tw{animation:tw ease-in-out infinite}',
    svg: times(n, () => `<circle cx="${f1(r() * w)}" cy="${f1(r() * h)}" r="${f1(0.8 + r() * 1.3)}" fill="#fff" class="tw" style="animation-delay:-${f1(r() * 6)}s;animation-duration:${f1(3 + r() * 5)}s"/>`),
  };
}

export function meteors(name) {
  const r = rnd(name);
  return {
    css: '@keyframes met{0%,80%{opacity:0;transform:none}82%{opacity:1}92%,100%{opacity:0;transform:translate(-270px,128px)}}.meteor{opacity:0;animation:met linear infinite}',
    svg: times(7, (i) => { const x = f1(260 + r() * 760), y = f1(16 + r() * 190), l = lerp(46, 104, r()); return `<g class="meteor" style="animation-duration:${f1(7 + r() * 8)}s;animation-delay:${f1(1 + i * 1.9)}s"><path d="M${x} ${y}l${f1(l)} ${f1(-l * 0.47)}" stroke="#fff" stroke-width="${f1(1.2 + r())}" stroke-linecap="round"/></g>`; }),
  };
}

export const lamps = (list, y0) => ({ svg: list.map(([x, y, R]) => `<circle cx="${x}" cy="${y - y0}" r="${f1(R * 3.2)}" fill="url(#lamp)" class="flick" style="animation-delay:-${(x % 37) / 10}s"/>`).join('') });

/* Water */

export function current(pts, y0, night, lines) {
  const r = rnd(`river${y0}`);
  const line = (offset) => pts.map(([x, y], j) => {
    const [ax, ay] = pts[Math.max(0, j - 1)], [bx, by] = pts[Math.min(pts.length - 1, j + 1)], l = Math.hypot(bx - ax, by - ay) || 1;
    return `${f1(x - ((by - ay) / l) * offset)} ${f1(y - y0 + ((bx - ax) / l) * offset * 0.6)}`;
  }).join('L');
  return {
    css: `@keyframes rv{to{stroke-dashoffset:-420}}.rv{fill:none;stroke:${night ? '#8fa9d0' : '#fff'};stroke-width:1.7;stroke-linecap:round;opacity:.6;animation:rv linear infinite}`,
    svg: times(lines, (i) => `<path class="rv" d="M${line(lerp(-16, 16, i / (lines - 1)))}" stroke-dasharray="${f1(16 + r() * 26)} ${f1(60 + r() * 80)}" style="animation-duration:${f1(7 + r() * 5)}s"/>`),
  };
}

/** Paper lanterns that visitors set on the water, given as [x, y] and drawn smaller the farther they are. */
export function lanterns(spots, night, near) {
  const paper = night ? '#ffe2a0' : '#fbe3b0';
  return {
    css: '@keyframes float{0%,100%{transform:translate(0,0) rotate(-2deg)}50%{transform:translate(5px,-3px) rotate(2.5deg)}}.float{animation:float 8s ease-in-out infinite}',
    svg: [...spots].sort((a, b) => a[1] - b[1]).map(([x, y], i) => {
      const s = lerp(0.42, 1, Math.min(1, y / near));
      return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s.toFixed(2)})"><g class="float" style="animation-delay:-${(i * 1.7) % 8}s"><circle r="52" cy="-10" fill="url(#lamp)" class="flick" style="animation-delay:-${(i * 0.9) % 4}s"/><path d="M-9-26h18l3 26h-24z" fill="${paper}" stroke="#5a3a1c" stroke-width="1.5"/><path d="M-11-27h22M-14 1h28" stroke="#3b2714" stroke-width="2.6" stroke-linecap="round"/><path d="M-7 9h14M-10 16h20M-6 23h12" stroke="#ffc873" stroke-width="2.4" stroke-linecap="round" opacity=".55"/></g></g>`;
    }).join(''),
  };
}

/* Visitors: the brush's own animals, drawn facing right in a 100-unit box with their feet on 100 */

const brush = vm.createContext({});
for (const file of ['engine', 'compose']) vm.runInContext(asset(`paint/brush/${file}.js`), brush);
vm.runInContext('const Scenes = { kit: {} };', brush);
vm.runInContext(asset('paint/brush/marks.js'), brush);
const ANIMALS = vm.runInContext('Marks.V', brush);

export function animal(kind, night) {
  const base = night ? [0.78, 0.86, 1] : [0.95, 0.94, 0.91];
  const color = (pigment, much) => `rgb(${pigment.map((v, i) => Math.round(255 * base[i] * Math.exp(-v * much * 0.85)))})`;
  return ANIMALS[kind].map(([type, d, a, c, e]) => {
    if (type === 'f') return `<path d="${d}" fill="${color(a, c)}"/>`;
    if (type === 'w') return `<path d="${d}" fill="${night ? '#c3cede' : '#f7f3ea'}" opacity="${a}"/>`;
    if (type === 'x') return '';
    return `<path d="${d}" fill="none" stroke="${color(c, e)}" stroke-width="${a}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join('');
}
