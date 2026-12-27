// Composes every tile: its slice of the painting, the parts that move over it, and its words.
import { BRIDGE, ISLAND, LAMPS, MOON, PATHS, REFLECTION, RIVER, SHORE, TILES, W, WISHES, Y } from './geometry.mjs';
import { air, animal, birds, current, f1, lamps, lanterns, lerp, meteors, mist, pilgrim, PILGRIM_CSS, rnd, stamp, stars, times, walker } from './parts.mjs';
import { place } from './places.mjs';
import { STATIONS } from './stations.mjs';

const STATION = { x: 112, y: 128, R: 86, gap: 18 };
const MOST_LANTERNS = 40;
export const PLAQUE = { width: 114, letters: 15 };

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** As few lines as the width allows, and as even as they can be. */
export function wrap(text, width) {
  const list = text.split(' '), best = [{ lines: [], unevenness: 0 }];
  for (let end = 1; end <= list.length; end++) {
    for (let start = end - 1; start >= 0; start--) {
      const line = list.slice(start, end).join(' ');
      if (line.length > width && end - start > 1) break;
      const lines = [...best[start].lines, line], unevenness = best[start].unevenness + (width - line.length) ** 2, now = best[end];
      if (!now || lines.length < now.lines.length || (lines.length === now.lines.length && unevenness < now.unevenness)) best[end] = { lines, unevenness };
    }
  }
  return best.at(-1).lines;
}
const within = (pts, y0, y1, { head = 2, foot = 2 } = {}) => pts.filter(([, y]) => y >= y0 + head && y <= y1 - foot).map(([x, y]) => [x, y - y0]);

/* A line of lettering: s text, x y place, z size, i italic, a anchor, c class, d delay */
const words = (list) => list.map((t) => `<text x="${t.x}" y="${f1(t.y)}" font-size="${t.z}" class="${[t.i ? 'i' : 'n', t.c].filter(Boolean).join(' ')}" text-anchor="${t.a ?? 'start'}"${t.d ? ` style="animation-delay:${t.d.toFixed(2)}s"` : ''}>${escape(t.s)}</text>`).join('');

// A name and two lines, centered on the middle of the seal beside them.
function label({ id, lines }, x, middle, a) {
  return [{ s: id, x, y: middle - 20, z: 29, a, c: 'rise', d: 0.5 }, ...lines.map((s, i) => ({ s, x, y: middle + 9 + i * 27, z: 26, i: 1, a, c: 'rise', d: 0.7 + i * 0.15 }))];
}

function frame(name, night, image, parts, text) {
  const [, , w, h] = TILES[name], fog = night ? '#5b6c90' : '#fbfaf6';
  const css = [...new Set(parts.map((p) => p.css ?? ''))].join('\n');
  // Without preserveAspectRatio="none", Safari's rounding of an image's box leaves a hairline between neighboring tiles.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="none">
<!-- walk · talk · meditate · painted by the same brush as pilgrimapp.org -->
<defs>
<radialGradient id="mist"><stop stop-color="${fog}" stop-opacity="${night ? 0.34 : 0.85}"/><stop offset="1" stop-color="${fog}" stop-opacity="0"/></radialGradient>
<radialGradient id="lamp"><stop stop-color="#ffd27a" stop-opacity=".85"/><stop offset=".4" stop-color="#ffb24d" stop-opacity=".28"/><stop offset="1" stop-color="#ffb24d" stop-opacity="0"/></radialGradient>
<radialGradient id="halo"><stop offset=".3" stop-color="${night ? '#e8efff' : '#fff'}" stop-opacity=".55"/><stop offset="1" stop-color="${night ? '#cfdcff' : '#fff'}" stop-opacity="0"/></radialGradient>
<filter id="ink" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".11" numOctaves="2" seed="4" result="a"/><feDisplacementMap in="SourceGraphic" in2="a" scale="3.2" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -7 5.1"/><feComposite in="b" operator="in"/></filter>
</defs>
<style>{{FONTS}}
.n{font-family:CG,Georgia,serif;font-weight:500}.i{font-family:CGI,Georgia,serif;font-style:italic;font-weight:500}
text{fill:${night ? '#e3eaf5' : '#26303b'};paint-order:stroke;stroke:${night ? '#111a2e' : '#f6f4ee'};stroke-width:5;stroke-opacity:.5;stroke-linejoin:round}
@keyframes rise{from{opacity:0;transform:translateY(9px)}}.rise{animation:rise 1.3s ease-out backwards}
@keyframes flick{0%,100%{opacity:.95}22%{opacity:.7}40%{opacity:1}63%{opacity:.78}81%{opacity:.93}}.flick{animation:flick 3.7s linear infinite}
${css}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<image href="data:image/webp;base64,${image}" width="${w}" height="${h}"/>${parts.map((p) => p.svg ?? '').join('\n')}${words(text)}</svg>`;
}

function threshold({ sky, date, counted }, night) {
  return [[
    {
      css: `@keyframes halo{50%{transform:scale(1.14);opacity:.95}}.halo{transform-origin:${MOON.x}px ${MOON.y}px;opacity:.6;animation:halo 10s ease-in-out infinite}@keyframes sweep{from{transform:translateX(-1300px)}to{transform:none}}.sweep{animation:sweep 4.2s cubic-bezier(.35,.1,.4,1) .4s backwards}.title{mask:url(#written)}`,
      svg: `<defs><linearGradient id="edge"><stop offset=".78" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="written" maskUnits="userSpaceOnUse" x="0" y="200" width="1000" height="200"><rect class="sweep" y="200" width="1300" height="200" fill="url(#edge)"/></mask></defs><circle cx="${MOON.x}" cy="${MOON.y}" r="${MOON.r * 2}" fill="url(#halo)" class="halo"/>`,
    },
    night ? stars(W, 300, 22) : {},
    night && sky.shower ? meteors(sky.shower.name + date) : {},
    birds(night, 238),
    mist('gate', W, [540, 610, 700]),
    night ? lamps(LAMPS.gate, 0) : {},
    walker('out', night, within(PATHS[0].pts, 0, Y.r1), { tall: [58, 74], seconds: 26, rest: 0.35, lamp: counted }),
    air(sky.season, night, 'gate', W, Y.r1, 70),
  ], [{ s: 'walk · talk · meditate', x: 500, y: 322, z: 88, a: 'middle', c: 'title' }]];
}

// Someone who crosses the snow or the grass now and then.
const VISITOR = { winter: 'hare', spring: 'frog', summer: 'hare', autumn: 'fox' };
function visitor(season, night) {
  const at = (x, y, side = 1) => `transform:translate(${x}px,${y}px) scale(${side * 0.3},.3)`;
  return {
    css: `@keyframes hop{0%,58%{${at(470, 268)}}60%{${at(438, 252)}}62%,66%{${at(404, 270)}}68%{${at(366, 250)}}70%,82%{${at(326, 272)}}82.1%{${at(326, 272, -1)}}84%{${at(380, 250, -1)}}86%{${at(430, 268, -1)}}88%,100%{${at(500, 262, -1)}}}.hop{${at(326, 272)};animation:hop 27s linear infinite}`,
    svg: `<g class="hop"><g transform="translate(50 -100) scale(-1 1)">${animal(VISITOR[season], night)}</g></g>`,
  };
}

const PATH_WALKERS = { 'open-pilgrimages': { path: 0, tall: [78, 84], seconds: 30, delay: -4, rest: 0.5 }, circle: { path: 1, tall: [80, 86], seconds: 30, delay: -13 } };
// The right tile is the left one mirrored: same margin, same gap, same heights.
function station(id) {
  const [x0, y0, w, h] = TILES[id], right = x0 > 0, y = y0 === Y.t1 ? 146 : STATION.y;
  const seal = right ? w - STATION.x : STATION.x, text = STATION.x + STATION.R + STATION.gap, stroll = PATH_WALKERS[id];
  return ({ sky, tended, date }, night) => [[
    id === 'talk-cli' ? current(RIVER.filter(([, ry]) => ry > 2560), y0, night, 4) : {},
    stamp({ kanji: STATIONS[id].kanji, days: tended[id], today: date }, seal, y, STATION.R, night, { delay: right ? 0.8 : 0.35 }),
    stroll ? walker('by', night, within(PATHS[stroll.path].pts, y0, y0 + h, { head: 92 }), stroll) : {},
    id === 'pilgrim-landing' ? visitor(sky.season, night) : {},
    air(sky.season, night, id, w, h, right ? 15 : 20),
  ], label(STATIONS[id], right ? w - text : text, y, right ? 'end' : 'start')];
}

function duckPlace({ sky, scene, duckLine }, night) {
  const [, y0, , h] = TILES.place, lines = wrap(duckLine, 40);
  return [[
    ...place(scene, night, y0),
    walker('down', night, within(PATHS[0].pts, y0, y0 + h, { head: 170, foot: 40 }), { tall: [66, 84], seconds: 44, delay: -9, rest: 0.75 }),
    mist('place', W, [96, 470]),
    air(sky.season, night, 'place', W, h, 42),
  ], lines.map((s, i) => ({ s, x: 962, y: 498 - (lines.length - 1 - i) * 26, z: 24, i: 1, a: 'end', c: 'rise', d: 1 + i * 0.3 }))];
}

// A little wooden plaque, hung where the wind can turn it.
function wish(text, [x, y], y0, night, i) {
  const lines = wrap(text, PLAQUE.letters), half = PLAQUE.width / 2, top = 30, h = 26 + lines.length * 17;
  return {
    css: '@keyframes swing{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3.4deg)}}.wish{animation:swing 6s ease-in-out infinite}.wish text{stroke:none;fill:#3a2415}',
    svg: `<g transform="translate(${x} ${y - y0})"><g class="wish" style="animation-delay:-${i * 2.3}s"><path d="M0-6L-15 ${top + 4}M0-6L15 ${top + 4}" stroke="${night ? '#d9b27c' : '#b5402c'}" stroke-width="1.8" fill="none"/><path d="M${-half} ${top + 12}L0 ${top}L${half} ${top + 12}V${top + h}H${-half}Z" fill="${night ? '#c79a63' : '#e3bd86'}" stroke="#6b4423" stroke-width="2" stroke-linejoin="round"/>${words(lines.map((s, j) => ({ s, x: 0, y: top + 30 + j * 17, z: 17, i: 1, a: 'middle' })))}</g></g>`,
    letters: text,
  };
}

// Two people talking on a bridge. In the cold their breath shows, and it takes turns.
function talk({ sky, question, wishes }, night) {
  const [, y0, , h] = TILES.talk, { x0, x1, y, rise } = BRIDGE, lines = wrap(question, 26), many = lines.length > 3, size = many ? 34 : 42, step = many ? 35 : 43, first = 176 - lines.length * step;
  const deck = (x) => f1(y - y0 - rise * (1 - Math.pow((x - (x0 + x1) / 2) / ((x1 - x0) / 2), 2)) - 5);
  const puffs = (x, py, toward, turn) => times(3, (i) => `<circle class="puff" cx="${x}" cy="${f1(py)}" r="7" fill="${night ? '#dbe6f7' : '#b9cbdb'}" style="--d:${toward * 24}px;animation-delay:${turn + i * 1.5}s"/>`);
  return [[
    current(RIVER, y0, night, 5),
    {
      css: `${PILGRIM_CSS}@keyframes nod{0%,45%,100%{transform:none}8%,24%{transform:translateY(1.5px) rotate(2.6deg)}16%,32%{transform:rotate(-1.4deg)}}.nod .leg,.nod .staff{animation:none}.nod .bob{animation:nod 10s ease-in-out infinite}.nod.b .bob{animation-delay:5s}@keyframes puff{0%{opacity:0;transform:scale(.25)}4%{opacity:.75}16%,100%{opacity:0;transform:translate(var(--d),-17px) scale(1.7)}}.puff{transform-box:fill-box;transform-origin:center;opacity:0;animation:puff 10s ease-out infinite}`,
      svg: `<g class="nod" transform="translate(436 ${deck(436)}) scale(.8)">${pilgrim(night)}</g><g class="nod b" transform="translate(518 ${deck(518)}) scale(-.75 .75)">${pilgrim(night)}</g>${sky.season === 'winter' ? puffs(453, deck(436) - 53, 1, 0) + puffs(503, deck(518) - 50, -1, 5) : ''}`,
    },
    night ? lamps(LAMPS.bridge, y0) : {},
    ...wishes.map((text, i) => wish(text, WISHES[i], y0, night, i)),
    mist('bridge', W, [430]),
    air(sky.season, night, 'bridge', W, h, 40),
  ], [
    ...lines.map((s, i) => ({ s, x: 505, y: first + i * step, z: size, a: 'middle', c: 'rise', d: 0.5 + i * 0.7 })),
    { s: 'bring it on a walk, or answer it here', x: 505, y: first + lines.length * step - 9, z: 23, i: 1, a: 'middle' },
  ]];
}

// Images cannot tell when they are looked at, so the heron keeps a 40-second round: whoever stays three breaths meets it.
function heron(night, y0) {
  const x = ISLAND.x - 60, y = ISLAND.y - 4 - y0;
  return {
    css: `@keyframes fly{0%,34.9%{opacity:0;transform:translate(1080px,60px) scale(.5)}35%{opacity:1;transform:translate(1080px,60px) scale(.5)}47.5%{opacity:1;transform:translate(${x + 34}px,${y - 74}px) scale(.94)}51.5%{opacity:1;transform:translate(${x + 4}px,${y - 44}px)}52.5%,85%{opacity:0;transform:translate(${x}px,${y - 42}px)}86%{opacity:1;transform:translate(${x - 8}px,${y - 52}px)}97%{opacity:1;transform:translate(-90px,30px) scale(.55)}97.1%,100%{opacity:0;transform:translate(-90px,30px) scale(.55)}}.fly{opacity:0;animation:fly 40s linear infinite}@keyframes flap{from{transform:rotate(26deg)}to{transform:rotate(-34deg)}}.flap{animation:flap .46s ease-in-out infinite alternate}@keyframes stand{0%,51.5%,86%,100%{opacity:0}52.5%,85%{opacity:1}}.stand{animation:stand 40s linear infinite}@keyframes dip{0%,86%,100%{transform:none}91%,95%{transform:rotate(-4deg)}}.dip{transform-origin:50px 100px;animation:dip 13s ease-in-out infinite}`,
    svg: `<g class="stand"><g transform="translate(${x} ${y}) scale(-.92 .92) translate(-50 -100)"><g class="dip">${animal('heron', night)}</g></g></g><g class="fly"><path d="M46 12L4 6C-8-2-24-6-40-2L-58 2L-40 6C-20 14 10 14 24 11L46 14" fill="${night ? '#7486a6' : '#93a3b2'}"/><g class="flap"><path d="M0 0C-14-20-40-30-66-24C-46-14-26-6-6 8Z" fill="${night ? '#5b6d8c' : '#7f91a3'}"/></g></g>`,
  };
}

// One brushed circle that opens and closes at breathing pace, around the moon in the water.
function breath(night, y0) {
  const x = REFLECTION.x, y = REFLECTION.y - y0, r = rnd('enso');
  const strands = times(34, (i) => {
    const q = i / 33, R = 118 + q * 21 + (r() - 0.5) * 2, from = -2.2 + r() * 0.12, to = from + lerp(5.35, 5.85, r()) - Math.abs(q - 0.45) * 0.9;
    let d = '';
    for (let k = 0; k <= 40; k++) {
      const t = k / 40, a = lerp(from, to, t), rad = R + Math.sin(a * 1.3) * 5 - t * 7 + Math.pow(1 - t, 6) * 4, dry = t > 0.52 && r() < (t - 0.45) * 0.62;
      d += `${k && !dry ? 'L' : 'M'}${f1(x + Math.cos(a) * rad)} ${f1(y + Math.sin(a) * rad)}`;
    }
    return `<path d="${d}" stroke-width="${f1(0.7 + r() * 1.1)}" opacity="${f1(0.4 + r() * 0.5)}"/>`;
  });
  const shimmer = times(11, (i) => `<path class="sh" d="M${f1(x - 40 + r() * 20)} ${f1(y - 58 + i * 11.5)}h${f1(40 + r() * 40)}" style="animation-delay:-${f1(r() * 5)}s;animation-duration:${f1(3 + r() * 3)}s"/>`);
  return {
    css: `@keyframes br{0%,100%{transform:scale(.8)}40%{transform:scale(1.13)}}.br{transform-origin:${x}px ${y}px;animation:br 10s cubic-bezier(.42,0,.5,1) infinite}@keyframes in{0%,42%,100%{opacity:0}6%,34%{opacity:1}}@keyframes ou{0%,40%,98%,100%{opacity:0}48%,90%{opacity:1}}.in{animation:in 10s linear infinite}.ou{opacity:0;animation:ou 10s linear infinite}@keyframes ri{0%,38%{transform:scale(.55);opacity:0}44%{opacity:.75}100%{transform:scale(1.9);opacity:0}}.ri{fill:none;stroke:${night ? '#a9bfe6' : '#fff'};stroke-width:1.5;transform-origin:${x}px ${y}px;opacity:0;animation:ri 10s ease-out infinite}@keyframes sh{50%{opacity:0;transform:translateX(9px)}}.sh{stroke:${night ? '#1a2a50' : '#8fb4c4'};stroke-width:2;stroke-linecap:round;opacity:.55;animation:sh ease-in-out infinite}`,
    svg: `${shimmer}${[0, 0.9].map((d) => `<ellipse class="ri" cx="${x}" cy="${y}" rx="150" ry="62" style="animation-delay:${d}s"/>`).join('')}<g class="br" fill="none" stroke="${night ? '#e9eefb' : '#22333f'}" stroke-linecap="round">${strands}</g>`,
  };
}

function lake({ sky, lanterns: set }, night) {
  const [, y0, , h] = TILES.lake, shore = SHORE - y0, line = REFLECTION.y - y0 + 206;
  const spots = set.slice(0, MOST_LANTERNS).map(([u, v]) => [500 + u * 4.5, lerp(shore + 44, h - 26, (v + 100) / 200)]);
  return [[
    ...(spots.length ? [lanterns(spots, night, h)] : []),
    breath(night, y0), heron(night, y0),
    night ? lamps(LAMPS.lake, y0) : {},
    mist('lake', W, [shore]),
    air(sky.season, night, 'lake', W, h, 44),
  ], [
    { s: 'breathe in', x: REFLECTION.x, y: line, z: 36, i: 1, a: 'middle', c: 'in' },
    { s: 'breathe out', x: REFLECTION.x, y: line, z: 36, i: 1, a: 'middle', c: 'ou' },
    { s: 'stay for three breaths', x: 60, y: line, z: 25, i: 1 },
  ]];
}

// On the water the seals lie flat and rock a little.
function afloat(id) {
  const [x0, , w, h] = TILES[id], right = x0 > 0, x = right ? w - 150 : 150, y = 118;
  return ({ sky, tended, date }, night) => {
    const seal = stamp({ kanji: STATIONS[id].kanji, days: tended[id], today: date }, x, y, 122, night, { delay: 0.5, afloat: true });
    const wave = (d) => `<ellipse class="wv" cx="${x}" cy="${y}" rx="126" ry="58" style="animation-delay:-${d}s"/>`;
    return [[
      {
        css: `${seal.css}@keyframes rock{50%{transform:translateY(5px)}}.rock{animation:rock 7s ease-in-out infinite}@keyframes wv{0%{transform:scale(.8);opacity:0}25%{opacity:.6}100%{transform:scale(1.35);opacity:0}}.wv{fill:none;stroke:${night ? '#a9bfe6' : '#fff'};stroke-width:1.4;transform-origin:${x}px ${y}px;animation:wv 9s ease-out infinite}`,
        svg: `${wave(0)}${wave(4.5)}<g class="rock">${seal.svg}</g>`,
      },
      air(sky.season, night, id, w, h, 12),
    ], label(STATIONS[id], right ? 206 : 294, y, right ? 'end' : 'start')];
  };
}

function horizon({ sky }, night) {
  const [, y0, , h] = TILES.horizon;
  return [[
    {
      css: '@keyframes glow{50%{opacity:.95}}.glow{opacity:.5;animation:glow 12s ease-in-out infinite}',
      svg: '<defs><radialGradient id="sun"><stop stop-color="#fff1cf" stop-opacity=".95"/><stop offset=".25" stop-color="#ffcf8e" stop-opacity=".55"/><stop offset="1" stop-color="#ffb77a" stop-opacity="0"/></radialGradient><clipPath id="sky"><path d="M0 0H1000V150L900 128L800 84L700 118L560 178L400 168L270 118L120 150L0 172Z"/></clipPath></defs><g clip-path="url(#sky)"><circle cx="556" cy="176" r="170" fill="url(#sun)" class="glow"/></g>',
    },
    walker('away', night, within(PATHS[2].pts, y0, y0 + h, { foot: 4 }), { tall: [104, 21], seconds: 34, delay: -5 }),
    mist('horizon', W, [286]),
    air(sky.season, night, 'horizon', W, h, 34),
  ], [{ s: 'Go for a walk.', x: 500, y: 92, z: 74, a: 'middle', c: 'rise', d: 0.6 }]];
}

const COMPOSE = { threshold, place: duckPlace, talk, lake, horizon, 'meditate-cli': afloat('meditate-cli'), pulse: afloat('pulse') };

/**
 * @param facts the day's facts
 * @param slice (key) => webp Buffer for a key like `lake-night`
 * @returns {Map<string, { svg: string, letters: { normal: string, italic: string } }>} each svg still has a {{FONTS}} mark to fill
 */
export function drawTiles(facts, slice) {
  const tiles = new Map();
  for (const name of Object.keys(TILES)) for (const night of [false, true]) {
    const key = `${name}-${night ? 'night' : 'day'}`, [parts, text] = (COMPOSE[name] ?? station(name))(facts, night);
    const letters = (italic) => [...new Set(text.filter((t) => Boolean(t.i) === italic).map((t) => t.s).join('') + (italic ? parts.map((p) => p.letters ?? '').join('') : ''))].join('');
    tiles.set(key, { svg: frame(name, night, slice(key).toString('base64'), parts, text), letters: { normal: letters(false), italic: letters(true) } });
  }
  return tiles;
}
