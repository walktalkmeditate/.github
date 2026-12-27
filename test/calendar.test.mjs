import assert from 'node:assert/strict';
import { test } from 'node:test';
import { daysBetween, skyOn } from '../src/calendar.mjs';

test('the moon wanes a few days after the full moon of December 2026', () => {
  const { phase } = skyOn('2026-12-27');
  assert.ok(phase > 0.6 && phase < 0.66, `phase ${phase}`);
});

test('the moon is new on the night the duck sets out', () => {
  const { phase } = skyOn('2027-02-06');
  assert.ok(phase < 0.03 || phase > 0.97, `phase ${phase}`);
});

test('each month belongs to its season', () => {
  const seasons = ['2027-01-15', '2027-04-15', '2027-07-15', '2027-10-15', '2027-12-01'].map((d) => skyOn(d).season);
  assert.deepEqual(seasons, ['winter', 'spring', 'summer', 'autumn', 'winter']);
});

test('lanterns float on the full moon and the two days after it', () => {
  const moons = ['2026-12-23', '2026-12-24', '2026-12-26', '2026-12-27'].map((d) => skyOn(d).lanternMoon);
  assert.deepEqual(moons, [null, 333, 333, null]);
});

test('meteors fall only within a night of a shower peak', () => {
  assert.equal(skyOn('2027-01-03').shower.name, 'Quadrantids');
  assert.equal(skyOn('2027-08-13').shower.name, 'Perseids');
  assert.equal(skyOn('2026-12-27').shower, null);
});

test('a shower peak near the new year is found from the year before', () => {
  assert.equal(skyOn('2027-01-02').shower.name, 'Quadrantids');
});

test('days are counted across a year boundary', () => {
  assert.equal(daysBetween('2026-12-30', '2027-01-02'), 3);
});
