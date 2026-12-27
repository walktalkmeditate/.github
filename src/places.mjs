// What moves where the duck is. Coordinates are the scroll's own; `y0` is the top of the tile.
import fs from 'node:fs';
import { DUCK, FALL, HOUSES, SEA, TOWER, W } from './geometry.mjs';
import { animal, f1, lerp, mist, rnd, times } from './parts.mjs';

const DUCK_PNG = fs.readFileSync(new URL('../paint/duck.png', import.meta.url)).toString('base64');

export function duck(y0) {
  const x = DUCK.x, y = DUCK.y - y0;
  return {
    css: `@keyframes duck{0%,100%{transform:rotate(-2.4deg)}50%{transform:translateY(-2.5px) rotate(2.4deg)}}.duck{transform-origin:${x}px ${y}px;animation:duck 4.8s ease-in-out infinite}`,
    svg: `<g class="duck"><image href="data:image/png;base64,${DUCK_PNG}" x="${x - 31}" y="${y - 56}" width="62" height="62"/></g>`,
  };
}

const rings = (x, y, night) => ({
  css: `@keyframes rp{0%{transform:scale(.2);opacity:.9}100%{transform:scale(1);opacity:0}}.rp{fill:none;stroke:${night ? '#a9c0e4' : '#fff'};stroke-width:1.6;transform-origin:${x}px ${y}px;animation:rp 5s ease-out infinite}`,
  svg: [0, 1.7, 3.4].map((d) => `<ellipse class="rp" cx="${x}" cy="${y}" rx="96" ry="17" style="animation-delay:-${d}s"/>`).join(''),
});

function falls(night, y0) {
  const x = FALL.x, top = FALL.top + 6 - y0, foot = FALL.foot - y0, r = rnd('falls');
  const water = times(20, () => {
    const o = lerp(-24, 24, r());
    return `<path class="fs" d="M${f1(x + o)} ${top}Q${f1(x + o * 1.25)} ${f1((top + foot) / 2)} ${f1(x + o * 1.5)} ${foot}" stroke="${r() < 0.6 ? '#fff' : night ? '#7f9cc8' : '#a8c4d8'}" stroke-width="${f1(1.2 + r() * 2.4)}" stroke-dasharray="${f1(14 + r() * 34)} ${f1(26 + r() * 44)}" style="animation-duration:${(0.85 + r() * 0.75).toFixed(2)}s" opacity="${f1(0.5 + r() * 0.5)}"/>`;
  });
  const spray = times(7, (i) => `<circle class="sp" cx="${x + (i - 3) * 15}" cy="${foot}" r="20" fill="url(#mist)" style="animation-delay:-${f1(i * 0.6)}s"/>`);
  const hold = [-8, 9, -10, 12, -14].map((a, i) => `${10 + i * 10}%{transform:translate(${x + (i % 2)}px,${top + (i % 2)}px) rotate(${a}deg)}`).join('');
  return {
    css: `@keyframes fs{to{stroke-dashoffset:-240}}.fs{fill:none;stroke-linecap:round;animation:fs linear infinite}@keyframes sp{0%{opacity:0;transform:none}30%{opacity:.9}100%{opacity:0;transform:translateY(-34px)}}.sp{animation:sp 4.2s ease-out infinite}`
      + `@keyframes twig{0%{opacity:0;transform:translate(${x - 5}px,${top - 6}px) rotate(12deg)}4%{opacity:1}${hold}56%{transform:translate(${x + 3}px,${top + 5}px) rotate(38deg);animation-timing-function:cubic-bezier(.5,0,.9,.6)}61%{transform:translate(${x + 5}px,${foot + 6}px) rotate(210deg)}64%{transform:translate(${x + 12}px,${foot + 22}px) rotate(186deg)}90%{opacity:1;transform:translate(${x + 86}px,${foot + 48}px) rotate(170deg)}96%,100%{opacity:0;transform:translate(${x + 112}px,${foot + 62}px) rotate(176deg)}}.twig{transform:translate(${x}px,${top}px) rotate(-8deg);animation:twig 17s linear infinite}`,
    svg: `${water}${spray}<g class="twig"><path d="M-9 0L9-1M2-1L7-7" stroke="${night ? '#1a1410' : '#5b3a22'}" stroke-width="2.6" stroke-linecap="round" fill="none"/></g>`,
  };
}

function forest(night) {
  const fog = mist('forest', W, [250, 312, 372]);
  return {
    css: `${fog.css}@keyframes owl{0%,40%,100%{transform:none}44%,60%{transform:scaleX(-1)}64%,90%{transform:none}}.owl{transform-origin:50px 0;animation:owl 21s step-end infinite}@keyframes ray{50%{opacity:.75}}.ray{opacity:.25;animation:ray 11s ease-in-out infinite}`,
    svg: `${[620, 742, 860].map((x, i) => `<path class="ray" d="M${x} 96L${x + 34} 96L${x - 74} 392L${x - 142} 392Z" fill="url(#ray)" style="animation-delay:-${i * 4}s"/>`).join('')}<defs><linearGradient id="ray" x2="0" y2="1"><stop stop-color="${night ? '#c9d8ff' : '#fff3c9'}" stop-opacity="${night ? 0.22 : 0.7}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>${fog.svg}`
      + `<g transform="translate(724 330) scale(.42)"><path d="M-46 100C-10 92 60 96 150 104" fill="none" stroke="${night ? '#111a22' : '#4a3a2c'}" stroke-width="9" stroke-linecap="round"/><g class="owl">${animal('owl', night)}</g></g>`,
  };
}

function coast(night, y0) {
  const r = rnd('coast'), top = SEA.top - y0, foot = SEA.foot - y0, foam = night ? '#9db8dc' : '#fff';
  const waves = times(26, () => { const d = r(), y = f1(lerp(top + 8, foot - 46, d)), l = f1(lerp(12, 64, d) * (0.6 + r())); return `<path class="wv2" d="M${f1(lerp(250, 990, r()))} ${y}q${f1(l / 2)} ${f1(-lerp(1, 4, d))} ${l} 0" stroke-width="${f1(lerp(0.8, 2, d))}" style="animation-delay:-${f1(r() * 7)}s;animation-duration:${f1(5 + r() * 4)}s"/>`; });
  return {
    css: `@keyframes wv2{0%,100%{opacity:0;transform:none}50%{opacity:.8;transform:translate(-16px,3px)}}.wv2{fill:none;stroke:${foam};stroke-linecap:round;animation:wv2 ease-in-out infinite}@keyframes surf{0%,100%{transform:translateY(-5px);opacity:.25}50%{transform:translateY(5px);opacity:.85}}.surf{fill:none;stroke:${foam};stroke-linecap:round;animation:surf 8s ease-in-out infinite}@keyframes sail{from{transform:translate(1040px,${top + 12}px)}to{transform:translate(180px,${top + 24}px)}}.sail{transform:translate(610px,${top + 18}px);animation:sail 120s linear -52s infinite}@keyframes gull{0%{transform:translate(1040px,58px)}60%,100%{transform:translate(180px,24px)}}.gull{transform:translate(560px,44px);animation:gull 33s linear infinite}@keyframes wing{50%{transform:scaleY(-.75)}}.wing{animation:wing .92s ease-in-out infinite}`,
    svg: `${waves}${[0, 3.6].map((d) => `<path class="surf" d="M330 ${foot - 4}C480 ${foot + 8} 640 ${foot - 14} 760 ${foot - 26}S930 ${foot - 44} 1000 ${foot - 46}" stroke-width="3" style="animation-delay:-${d}s"/>`).join('')}<g class="sail"><path d="M-15 0h32l-6 8h-20z" fill="${night ? '#141d2e' : '#4b4038'}"/><path d="M0-2V-34C13-24 17-12 16-4zM-3-4V-28C-10-20-12-10-12-5z" fill="${night ? '#ccd7ea' : '#fbf6ea'}" stroke="${night ? '#141d2e' : '#6b6055'}"/></g>`
      + `<g class="gull">${[[0, 0], [38, 14], [70, -6]].map(([x, y], i) => `<g transform="translate(${x} ${y})"><path class="wing" style="animation-delay:-${i * 0.3}s" d="M-9-3Q-4-6 0 0Q4-6 9-3" fill="none" stroke="${night ? '#aebcd6' : '#46525e'}" stroke-width="1.9" stroke-linecap="round"/></g>`).join('')}</g>`,
  };
}

function town(night, y0) {
  const smoke = [HOUSES[1], HOUSES[7], HOUSES[2]].map(([x, foot, , h], i) => times(4, (j) => `<circle class="smoke" cx="${x + 12}" cy="${foot - h - 26 - y0}" r="6" fill="${night ? '#8f9dbb' : '#b9b6ae'}" style="animation-delay:-${f1(j * 2 + i * 0.7)}s"/>`)).join('');
  const windows = night ? HOUSES.map(([x, foot, w, h], i) => [-0.24, 0.2].map((k) => `<rect x="${f1(x + k * w)}" y="${f1(foot - h * 0.62 - y0)}" width="${f1(w * 0.12)}" height="${f1(h * 0.3)}" fill="#ffce7a" class="flick" style="animation-delay:-${(i * 0.7) % 3.7}s"/>`).join('')).join('') : '';
  const glow = night ? HOUSES.map(([x, foot, w, h]) => `<circle cx="${x}" cy="${f1(foot - h * 0.4 - y0)}" r="${w * 0.7}" fill="url(#lamp)" opacity=".28"/>`).join('') : '';
  const bx = TOWER.x, bell = TOWER.y - TOWER.h - y0 + 22;
  return {
    css: `@keyframes smoke{0%{opacity:0;transform:scale(.4)}20%{opacity:.6}100%{opacity:0;transform:translate(26px,-54px) scale(2.1)}}.smoke{transform-box:fill-box;transform-origin:center;animation:smoke 8s ease-out infinite}@keyframes bell{0%,70%,100%{transform:rotate(0)}74%,82%,90%{transform:rotate(17deg)}78%,86%,94%{transform:rotate(-15deg)}}.bell{transform-origin:${bx}px ${bell}px;animation:bell 24s ease-in-out infinite}`,
    svg: `${smoke}${glow}${windows}<g class="bell"><path d="M${bx - 6} ${bell + 14}q2-14 6-14t6 14z" fill="${night ? '#d9a85a' : '#9a6b32'}" stroke="#3b2714"/></g>`,
  };
}

const PLACES = { falls, forest, coast, town };
/** The scene's own life, and the pool every scene shares. */
export const place = (scene, night, y0) => [PLACES[scene](night, y0), rings(FALL.x, FALL.foot + 22 - y0, night), duck(y0)];
