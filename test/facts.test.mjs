import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countedOn, duckFrom, freshWalks, gatherWishes, lakeLanterns, parseQuestions, questionOn, recall, recallEach, stillAfloat, tendedDays, wishesFrom } from '../src/facts.mjs';

const comment = (body, createdAt, hearts = ['momentmaker']) => ({ body, createdAt, reactionGroups: [{ content: 'HEART', reactors: { nodes: hearts.map((login) => ({ login })) } }] });

test('fresh walks are those counted in the past seven days', () => {
  const notes = [{ date: '2026-12-20', walks: 9 }, { date: '2026-12-21', walks: 3 }, { date: '2026-12-27', walks: 4 }];
  assert.equal(freshWalks(notes, '2026-12-27'), 7);
});

test('a note from the future is not counted', () => {
  assert.equal(freshWalks([{ date: '2026-12-28', walks: 5 }], '2026-12-27'), 0);
});

test('the pilgrim has a lantern only on a day walks were counted', () => {
  const notes = [{ date: '2026-12-26', walks: 3 }];
  assert.equal(countedOn(notes, '2026-12-26'), true);
  assert.equal(countedOn(notes, '2026-12-27'), false);
});

test('tonight’s lanterns come before the few that stayed', () => {
  const open = { moon: 333, lanterns: [{ u: 5, v: 6 }] }, kept = { 333: [[-6, 23]] };
  assert.deepEqual(lakeLanterns({ open, kept }, 333), [[5, 6]]);
});

test('once the night is over, the lanterns that stayed are shown', () => {
  assert.deepEqual(lakeLanterns({ open: { lanterns: [] }, kept: { 333: [[-6, 23], [34, 34]] } }, 333), [[-6, 23], [34, 34]]);
});

test('the lake is empty when no lantern moon is near', () => {
  assert.deepEqual(lakeLanterns({ open: { lanterns: [] }, kept: { 333: [[-6, 23]] } }, null), []);
});

test('lanterns stay on the water between the night closing and the few being kept', () => {
  const before = { notes: [], kept: {}, open: { moon: 334, lanterns: [{ u: 5, v: 6 }] } }, now = { notes: [], kept: { 333: [] }, open: { lanterns: [] } };
  assert.deepEqual(lakeLanterns(stillAfloat(now, before), 334), [[5, 6]]);
});

test('once the few are kept, last night’s crowd is let go', () => {
  const before = { kept: {}, open: { moon: 334, lanterns: [{ u: 5, v: 6 }] } }, now = { kept: { 334: [[1, 2]] }, open: { lanterns: [] } };
  assert.deepEqual(lakeLanterns(stillAfloat(now, before), 334), [[1, 2]]);
});

test('a first run has no earlier lanterns to remember', () => {
  const now = { kept: {}, open: { lanterns: [] } };
  assert.deepEqual(stillAfloat(now, undefined), now);
});

test('questions are read from the site’s files with their quotes undone', () => {
  assert.deepEqual(parseQuestions('questions:\n  - text: "What is \\"home\\"?"\n    stage: opening\n  - text: "When?"\n'), ['What is "home"?', 'When?']);
});

test('the question changes every day and comes round again', () => {
  const list = ['a', 'b', 'c'], days = ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30'].map((d) => questionOn(list, d));
  assert.equal(new Set(days.slice(0, 3)).size, 3);
  assert.equal(days[0], days[3]);
});

test('only answers an owner gave a heart are hung', () => {
  const list = [comment('from a stranger', '2027-01-01T00:00:00Z', ['someone']), comment('from a friend', '2027-01-02T00:00:00Z')];
  assert.deepEqual(wishesFrom(list, ['momentmaker']), ['from a friend']);
});

test('the three newest wishes are hung, newest first', () => {
  const list = [1, 2, 3, 4].map((n) => comment(`wish ${n}`, `2027-01-0${n}T00:00:00Z`));
  assert.deepEqual(wishesFrom(list, ['momentmaker']), ['wish 4', 'wish 3', 'wish 2']);
});

test('a wish loses its markdown, its links and the names in it', () => {
  assert.deepEqual(wishesFrom([comment('**To walk** with @someone, see https://example.org', '2027-01-01T00:00:00Z')], ['momentmaker']), ['To walk with, see']);
});

test('a long wish ends at a whole word', () => {
  const [wish] = wishesFrom([comment('To walk slowly enough that the birds do not notice me at all', '2027-01-01T00:00:00Z')], ['momentmaker']);
  assert.ok(wish.length <= 42, wish);
  assert.match(wish, /^To walk slowly enough that the birds do…$/);
});

test('a wish in a wider script is shorter, since each character takes more room', () => {
  const [wish] = wishesFrom([comment('ゆっくり歩いて鳥の声を聞きながら遠くの山まで行きたいです', '2027-01-01T00:00:00Z')], ['momentmaker']);
  assert.equal(wish, 'ゆっくり歩いて鳥の声を聞きながら…');
});

test('older pages are read until three hearted answers are found', async () => {
  const pages = { newest: { nodes: Array.from({ length: 100 }, (_, i) => comment(`noise ${i}`, '2027-03-01T00:00:00Z', [])), pageInfo: { hasPreviousPage: true, startCursor: 'older' } }, older: { nodes: [1, 2, 3].map((n) => comment(`wish ${n}`, `2027-01-0${n}T00:00:00Z`)), pageInfo: { hasPreviousPage: true, startCursor: 'oldest' } } };
  const asked = [];
  const wishes = await gatherWishes(async (before) => { asked.push(before); return pages[before ?? 'newest']; }, ['momentmaker']);
  assert.deepEqual(wishes, ['wish 3', 'wish 2', 'wish 1']);
  assert.deepEqual(asked, [null, 'older']);
});

test('reading stops at the first answer ever given', async () => {
  assert.deepEqual(await gatherWishes(async () => ({ nodes: [comment('only one', '2027-01-01T00:00:00Z')], pageInfo: { hasPreviousPage: false } }), ['momentmaker']), ['only one']);
});

test('an answer with nothing left to show is not hung', () => {
  assert.deepEqual(wishesFrom([comment('https://example.org', '2027-01-01T00:00:00Z')], ['momentmaker']), []);
});

test('a history becomes the days of its last eight months of work', () => {
  const log = Array.from({ length: 10 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}-05`).concat('2026-10-05').join('\n');
  const days = tendedDays(log);
  assert.equal(Object.keys(days).length, 8);
  assert.equal(days['2026-10-05'], 2);
  assert.equal(days['2026-02-05'], undefined);
});

test('the duck brings its newest line and where it is', () => {
  const feed = { duck: { route: 'r', stageName: 'Nachi', watch: 'the Nachi falls' }, entries: [{ date: '2026-12-27', paragraphs: ['A twig.', 'Gone.'] }, { date: '2026-12-26', paragraphs: ['Frost.'] }] };
  assert.deepEqual(duckFrom(feed), { route: 'r', stageName: 'Nachi', watch: 'the Nachi falls', line: 'A twig. Gone.' });
});

test('a source that answers is used and one that fails is remembered', async () => {
  const facts = await recall({ moon: async () => 'new', duck: async () => { throw new Error('down'); } }, { moon: 'old', duck: 'yesterday' }, () => {});
  assert.deepEqual(facts, { moon: 'new', duck: 'yesterday' });
});

test('a source that fails with nothing to remember stops the run', async () => {
  await assert.rejects(recall({ duck: async () => { throw new Error('down'); } }, {}, () => {}), /duck: down/);
});

test('one project that cannot be read does not hold back the others', async () => {
  const read = async (id) => { if (id === 'b') throw new Error('gone'); return { new: id }; };
  assert.deepEqual(await recallEach(['a', 'b'], read, { a: { old: 1 }, b: { old: 2 } }, () => {}), { a: { new: 'a' }, b: { old: 2 } });
});

test('a project never read before has no days yet', async () => {
  const read = async (id) => { if (id === 'b') throw new Error('private'); return { new: id }; };
  assert.deepEqual(await recallEach(['a', 'b'], read, undefined, () => {}), { a: { new: 'a' }, b: {} });
});

test('when no project can be read, the source has failed', async () => {
  await assert.rejects(recallEach(['a', 'b'], async () => { throw new Error('offline'); }, {}, () => {}), /offline/);
});
