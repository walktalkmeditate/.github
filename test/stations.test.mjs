import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { STATIONS, stationless } from '../src/stations.mjs';

const kanji = JSON.parse(fs.readFileSync(new URL('../fonts/kanji.json', import.meta.url)));

test('every station has a character that can be drawn', () => {
  assert.deepEqual(Object.values(STATIONS).filter((s) => !kanji[s.kanji]).map((s) => s.id), []);
});

test('no two stations share a character', () => {
  assert.equal(new Set(Object.values(STATIONS).map((s) => s.kanji)).size, Object.keys(STATIONS).length);
});

test('a public repo with no place on the path is reported', () => {
  const repos = [...Object.keys(STATIONS), '.github', 'homebrew-tap', 'rubberduck-walk', 'new-thing'].map((name) => ({ name, archived: false, fork: false }));
  assert.deepEqual(stationless(repos), ['new-thing']);
});

test('forks and archived repos need no place', () => {
  assert.deepEqual(stationless([{ name: 'a-fork', fork: true, archived: false }, { name: 'an-archive', fork: false, archived: true }]), []);
});
