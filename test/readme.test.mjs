import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TILES } from '../src/geometry.mjs';
import { profileReadme } from '../src/readme.mjs';
import { STATIONS } from '../src/stations.mjs';

const readme = (over = {}) => profileReadme({ question: 'What is "home" & why?', duckLine: 'Frost.', wishes: ['to walk'], ...over }, 'https://example.org/');

test('every tile is there once, in reading order', () => {
  assert.deepEqual([...readme().matchAll(/src="https:\/\/example\.org\/(.+?)-day\.svg"/g)].map((m) => m[1]), Object.keys(TILES));
});

test('each row of tiles is exactly as wide as the page', () => {
  const rows = {};
  Object.values(TILES).forEach(([, y], i) => { rows[y] = (rows[y] ?? 0) + Number([...readme().matchAll(/width="(\d+)%"/g)][i][1]); });
  assert.deepEqual([...new Set(Object.values(rows))], [100]);
});

test('no space slips between tiles, where it would show as a gap', () => {
  assert.doesNotMatch(readme().split('</p>')[0], /<\/a>\s+<a/);
});

test('quotes in a question do not end its description early', () => {
  assert.match(readme(), /alt="[^"]*What is &quot;home&quot; &amp; why\?[^"]*"/);
});

test('every project is also listed in plain words', () => {
  for (const { id, url } of Object.values(STATIONS)) assert.ok(readme().includes(`- [${id}](${url}): `), id);
});
