// What the date alone decides: the season, the moon, and which nights are special.
const DAY = 864e5, RAD = Math.PI / 180, SYNODIC = 29.530588861;
const SEASONS = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
const WARMTH = { winter: 3, spring: 14, summer: 25, autumn: 13 };

// Usual peak nights, as on pilgrimapp.org; a peak drifts a day either way.
const SHOWERS = [
  { name: 'Quadrantids', month: 0, day: 3 },
  { name: 'Lyrids', month: 3, day: 22 },
  { name: 'Eta Aquariids', month: 4, day: 6 },
  { name: 'Perseids', month: 7, day: 12 },
  { name: 'Orionids', month: 9, day: 21 },
  { name: 'Leonids', month: 10, day: 17 },
  { name: 'Geminids', month: 11, day: 14 },
];
const NIGHTS_OF_LANTERNS = 3;

const midnight = (iso) => Date.parse(`${iso}T00:00:00Z`);
export const daysBetween = (from, to) => Math.round((midnight(to) - midnight(from)) / DAY);

// The k-th new moon since January 2000 and the full moon after it (Meeus, Astronomical Algorithms, ch. 49, largest terms).
function lunation(k, c) {
  const T = k / 1236.85, s = (d) => Math.sin(d * RAD), E = 1 - 0.002516 * T;
  const M = 2.5534 + 29.1053567 * k, m = 201.5643 + 385.81693528 * k, F = 160.7108 + 390.67050284 * k, O = 124.7746 - 1.56375588 * k;
  const jde = 2451550.09766 + SYNODIC * k + 0.00015437 * T * T
    + c[0] * s(m) + c[1] * E * s(M) + c[2] * s(2 * m) + c[3] * s(2 * F) + c[4] * E * s(m - M)
    + c[5] * E * s(m + M) + c[6] * E * E * s(2 * M) - 0.00111 * s(m - 2 * F) - 0.00057 * s(m + 2 * F)
    + 0.00056 * E * s(2 * m + M) - 0.00042 * s(3 * m) + 0.00042 * E * s(M + 2 * F) + 0.00038 * E * s(M - 2 * F) - 0.00017 * s(O);
  return (jde - 2440587.5) * DAY - 69e3;
}
const newMoon = (k) => lunation(k, [-0.4072, 0.17241, 0.01608, 0.01039, 0.00739, -0.00514, 0.00208]);
const fullMoon = (k) => lunation(k + 0.5, [-0.40614, 0.17302, 0.01614, 0.01043, 0.00734, -0.00515, 0.00209]);

function moonOf(time) {
  let k = Math.floor((time - Date.UTC(2000, 0, 6, 18, 14)) / (SYNODIC * DAY)) - 1;
  while (newMoon(k + 1) <= time) k++;
  return k;
}

function showerOn(iso) {
  const year = Number(iso.slice(0, 4));
  return SHOWERS.find(({ month, day }) => [year - 1, year, year + 1].some((y) => Math.abs(midnight(iso) - Date.UTC(y, month, day)) <= DAY)) ?? null;
}

export function skyOn(iso) {
  const evening = midnight(iso) + 21 * 36e5, k = moonOf(evening);
  const sinceFull = daysBetween(new Date(fullMoon(k)).toISOString().slice(0, 10), iso);
  const season = SEASONS[Number(iso.slice(5, 7)) - 1];
  return {
    season,
    warmth: WARMTH[season],
    dayOfYear: daysBetween(`${iso.slice(0, 4)}-01-01`, iso) + 1,
    phase: (evening - newMoon(k)) / (newMoon(k + 1) - newMoon(k)),
    shower: showerOn(iso),
    lanternMoon: sinceFull >= 0 && sinceFull < NIGHTS_OF_LANTERNS ? k : null,
  };
}
