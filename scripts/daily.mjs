// One day's page: read the facts, paint, draw the tiles, write the README.
// usage: node scripts/daily.mjs [--date=YYYY-MM-DD] [--out=_site] [--readme=profile/README.md] [--facts=file.json] [--images=url]
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { DISCUSSION, IMAGES, OWNERS } from '../src/config.mjs';
import { dayOf } from '../src/day.mjs';
import { recall } from '../src/facts.mjs';
import { letter } from '../src/fonts.mjs';
import { profileReadme } from '../src/readme.mjs';
import { sources } from '../src/sources.mjs';
import { drawTiles } from '../src/tiles.mjs';
import { paint } from './paint.mjs';

const { values: options } = parseArgs({ options: {
  date: { type: 'string', default: new Date().toISOString().slice(0, 10) },
  out: { type: 'string', default: '_site' },
  readme: { type: 'string', default: 'profile/README.md' },
  images: { type: 'string', default: IMAGES },
  facts: { type: 'string' },
} });

// The last good answers are published beside the tiles, so they never clutter the repo's history.
async function lastGood() {
  try {
    const response = await fetch(`${IMAGES}facts.json`, { signal: AbortSignal.timeout(20_000) });
    return response.ok ? await response.json() : {};
  } catch {
    return {};
  }
}

async function ask() {
  const before = await lastGood();
  return recall(sources({ discussion: DISCUSSION, token: process.env.GITHUB_TOKEN, owners: OWNERS, before }), before);
}

const said = options.facts ? JSON.parse(await fs.readFile(options.facts, 'utf8')) : await ask();
const day = dayOf(options.date, said);
const slices = await paint({ sky: day.sky, scene: day.scene, freshPrints: day.freshPrints });
const tiles = await letter(drawTiles(day, (key) => slices.get(key)));

await fs.mkdir(options.out, { recursive: true });
await Promise.all([...tiles].map(([key, svg]) => fs.writeFile(path.join(options.out, `${key}.svg`), svg)));
await fs.writeFile(path.join(options.out, 'facts.json'), JSON.stringify(said));
await fs.writeFile(options.readme, profileReadme(day, options.images));

const visit = [...tiles].filter(([key]) => key.endsWith('-day')).reduce((sum, [, svg]) => sum + svg.length, 0);
console.log(`${day.date} · ${day.sky.season} · ${day.scene} · ${day.freshPrints} fresh prints · ${day.wishes.length} wishes · ${day.lanterns.length} lanterns${day.sky.shower ? ` · ${day.sky.shower.name}` : ''} · ${(visit / 1048576).toFixed(2)} MB`);
