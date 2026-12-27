import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayOf } from '../src/day.mjs';
import { answersFrom } from '../src/facts.mjs';

const said = {
  walks: { notes: [{ date: '2026-12-24', walks: 4 }], kept: { 333: [[-6, 23]] }, open: { lanterns: [] } },
  questions: ['one?', 'two?'], duck: { watch: 'the Nachi falls', line: 'Frost.', terrain: [] }, tended: {}, answers: { url: 'https://example.org/1', wishes: ['to walk'] },
};

test('a day is put together from what the sources said', () => {
  const { scene, duckLine, counted, freshPrints, lanterns, wishes, questionUrl } = dayOf('2026-12-24', said);
  assert.deepEqual({ scene, duckLine, counted, freshPrints, lanterns, wishes, questionUrl }, { scene: 'falls', duckLine: 'Frost.', counted: true, freshPrints: 20, lanterns: [[-6, 23]], wishes: ['to walk'], questionUrl: 'https://example.org/1' });
});

test('only hearted answers are kept, since what is remembered is published', () => {
  const comment = (body, login) => ({ body, createdAt: '2027-01-01T00:00:00Z', reactionGroups: [{ content: 'HEART', reactors: { nodes: [{ login }] } }] });
  const kept = answersFrom({ url: 'https://example.org/1', comments: { nodes: [comment('private to the thread', 'someone'), comment('hung', 'momentmaker')] } }, ['momentmaker']);
  assert.deepEqual(kept, { url: 'https://example.org/1', wishes: ['hung'] });
});
