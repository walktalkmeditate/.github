import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groundAt, sceneFor } from '../src/place.mjs';

test('what the duck is watching decides the scene', () => {
  assert.equal(sceneFor({ watch: 'the Nachi falls', stageName: 'Kumano Nachi Taisha' }), 'falls');
  assert.equal(sceneFor({ watch: 'the old cedars along the Okunoin approach' }), 'forest');
  assert.equal(sceneFor({ watch: 'the sea from the lighthouse' }), 'coast');
  assert.equal(sceneFor({ watch: 'the cathedral square' }), 'town');
});

test('without a watched thing, the ground under the stage decides', () => {
  assert.equal(sceneFor({ stageName: 'Pontedeume', terrain: ['paved', 'coastal'] }), 'coast');
  assert.equal(sceneFor({ stageName: 'Takahara', terrain: ['mountain', 'dirt'] }), 'forest');
  assert.equal(sceneFor({ stageName: 'Burgos', terrain: ['paved', 'urban'] }), 'town');
});

test('an unknown place is a forest', () => {
  assert.equal(sceneFor({}), 'forest');
});

test('a word inside another word does not count', () => {
  assert.equal(sceneFor({ watch: 'the season turning', terrain: ['urban'] }), 'town');
});

test('the ground at a stage is that of the stretch walked to reach it', () => {
  const stages = [
    { start: { name: { en: 'Ferrol' } }, end: { name: { en: 'Neda' } }, terrainTypes: ['urban'] },
    { start: { name: { en: 'Neda' } }, end: { name: { en: 'Pontedeume' } }, terrainTypes: ['coastal'] },
  ];
  assert.deepEqual(groundAt(stages, 'Pontedeume'), ['coastal']);
  assert.deepEqual(groundAt(stages, 'Neda'), ['urban']);
  assert.deepEqual(groundAt(stages, 'Ferrol'), ['urban']);
  assert.deepEqual(groundAt(stages, 'somewhere to rest'), []);
});
