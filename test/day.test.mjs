import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayOf } from '../src/day.mjs';

const said = {
  walks: { notes: [{ date: '2026-12-24', walks: 4 }], kept: { 333: [[-6, 23]] }, open: { lanterns: [] } },
  questions: ['one?', 'two?'], duck: { watch: 'the Nachi falls', line: 'Frost.', terrain: [] }, tended: {}, answers: { url: 'https://example.org/1', wishes: ['to walk'] },
};

test('a day is put together from what the sources said', () => {
  const { scene, duckLine, counted, freshPrints, lanterns, wishes, questionUrl } = dayOf('2026-12-24', said);
  assert.deepEqual({ scene, duckLine, counted, freshPrints, lanterns, wishes, questionUrl }, { scene: 'falls', duckLine: 'Frost.', counted: true, freshPrints: 20, lanterns: [[-6, 23]], wishes: ['to walk'], questionUrl: 'https://example.org/1' });
});

test('a station with no history yet has no days', () => {
  assert.deepEqual(dayOf('2026-12-24', said).tended.pulse, {});
});
