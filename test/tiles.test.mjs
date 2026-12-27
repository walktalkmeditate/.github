import assert from 'node:assert/strict';
import { test } from 'node:test';
import { skyOn } from '../src/calendar.mjs';
import { TILES, WISHES } from '../src/geometry.mjs';
import { STATIONS } from '../src/stations.mjs';
import { drawTiles, PLAQUE } from '../src/tiles.mjs';
import { breadth, breakable, wrap } from '../src/lettering.mjs';

const day = (over = {}) => ({
  date: '2026-12-27', sky: skyOn('2026-12-27'), scene: 'falls', question: 'When do you feel most alive?', duckLine: 'A twig holds on.', wishes: [], lanterns: [], counted: false,
  tended: Object.fromEntries(Object.keys(STATIONS).map((id) => [id, { '2026-12-01': 2, '2026-12-20': 5 }])), ...over,
});
const slice = () => Buffer.from('slice');
const tile = (facts, name) => drawTiles(facts, slice).get(name).svg;

test('there is a day and a night for every tile, at the painted size', () => {
  const tiles = drawTiles(day(), slice);
  for (const [name, [, , w, h]] of Object.entries(TILES)) for (const time of ['day', 'night']) assert.match(tiles.get(`${name}-${time}`).svg, new RegExp(`viewBox="0 0 ${w} ${h}"`), `${name}-${time}`);
  assert.equal(tiles.size, Object.keys(TILES).length * 2);
});

test('every tile fills its box, so Safari shows no gap, and stands still on request', () => {
  for (const { svg } of drawTiles(day(), slice).values()) {
    assert.match(svg, /preserveAspectRatio="none"/);
    assert.match(svg, /prefers-reduced-motion:reduce/);
  }
});

test('the same day draws the same tiles', () => {
  const draw = () => [...drawTiles(day(), slice)].map(([name, { svg }]) => name + svg).join();
  assert.equal(draw(), draw());
});

test('a pair of stations is a mirror image', () => {
  const at = (id) => tile(day(), `${id}-day`).match(/<g class="station" transform="translate\((\S+) (\S+)\)"/).slice(1).map(Number);
  for (const [left, right] of [['pilgrim-ios', 'pilgrim-android'], ['talk-cli', 'pilgrim-podcast'], ['circle', 'walktalkmeditate'], ['meditate-cli', 'pulse']]) {
    const [lx, ly] = at(left), [rx, ry] = at(right);
    assert.equal(TILES[right][2] - rx, lx, `${left} and ${right} margins`);
    assert.equal(ry, ly, `${left} and ${right} heights`);
  }
});

test('words from outside are written as text, never as markup', () => {
  const svg = tile(day({ wishes: ['<script>&"'], duckLine: 'rain & <b>' }), 'talk-day') + tile(day({ duckLine: 'rain & <b>' }), 'place-day');
  assert.doesNotMatch(svg, /<script>|<b>/);
  assert.match(svg, /&lt;script&gt;&amp;/);
});

test('each tile reports the letters its fonts need', () => {
  assert.match(drawTiles(day({ wishes: ['Zebra'] }), slice).get('talk-day').letters.italic, /Z/);
});

test('snow, petals, fireflies and leaves keep to their seasons', () => {
  const life = (date, time) => tile(day({ sky: skyOn(date) }), `lake-${time}`).match(/class="(snow|petals|seeds|fireflies|leaves)"/)?.[1];
  assert.deepEqual([life('2027-01-15', 'day'), life('2027-04-15', 'day'), life('2027-07-15', 'day'), life('2027-07-15', 'night'), life('2027-10-15', 'day')], ['snow', 'petals', 'seeds', 'fireflies', 'leaves']);
});

test('breath shows only in the cold', () => {
  assert.match(tile(day(), 'talk-day'), /class="puff"/);
  assert.doesNotMatch(tile(day({ sky: skyOn('2027-07-15') }), 'talk-day'), /class="puff"/);
});

test('meteors fall at night, and only when there is a shower', () => {
  const shower = day({ sky: skyOn('2027-01-03') });
  assert.match(tile(shower, 'threshold-night'), /class="meteor"/);
  assert.doesNotMatch(tile(shower, 'threshold-day'), /class="meteor"/);
  assert.doesNotMatch(tile(day(), 'threshold-night'), /class="meteor"/);
});

test('the pilgrim carries a lantern when walks were counted', () => {
  assert.match(tile(day({ counted: true }), 'threshold-day'), /class="handlamp"/);
  assert.doesNotMatch(tile(day(), 'threshold-day'), /class="handlamp"/);
});

test('each lantern set on the water floats on the lake', () => {
  assert.equal(tile(day({ lanterns: [[0, 0], [50, 20]] }), 'lake-night').match(/class="float"/g).length, 2);
  assert.doesNotMatch(tile(day(), 'lake-night'), /class="float"/);
});

test('every place can be drawn', () => {
  for (const scene of ['falls', 'forest', 'coast', 'town']) assert.match(tile(day({ scene }), 'place-night'), /class="duck"/, scene);
});

test('text wraps at whole words', () => {
  assert.deepEqual(wrap('one two three four', 9), ['one two', 'three', 'four']);
});

test('no line is left with one lonely word when the others can share', () => {
  assert.deepEqual(wrap('A twig holds on at the lip of the falls, then becomes the fastest twig in the valley.', 40), ['A twig holds on at the lip of', 'the falls, then becomes the', 'fastest twig in the valley.']);
});

test('a short word is not stranded between two long lines', () => {
  assert.deepEqual(wrap('What is your most treasured childhood memory?', 26), ['What is your', 'most treasured', 'childhood memory?']);
});

test('a word longer than the line gets a line of its own', () => {
  assert.deepEqual(wrap('a pilgrimage', 5), ['a', 'pilgrimage']);
});

test('a wish without spaces is broken to fit its plaque', () => {
  const lines = wrap(breakable('ゆっくり歩いて鳥の声を聞きなが…', PLAQUE.letters), PLAQUE.letters);
  assert.ok(lines.length > 1);
  for (const line of lines) assert.ok(breadth(line) <= PLAQUE.letters, line);
});

test('a project with no days yet still has a seal', () => {
  const svg = tile(day({ tended: { ...day().tended, pulse: {} } }), 'pulse-day');
  assert.match(svg, /class="station"/);
  assert.doesNotMatch(svg, /NaN|undefined/);
});

test('no two wishes hang in front of each other', () => {
  const xs = WISHES.map(([x]) => x).sort((a, b) => a - b);
  xs.slice(1).forEach((x, i) => assert.ok(x - xs[i] >= PLAQUE.width, `${xs[i]} and ${x}`));
});
