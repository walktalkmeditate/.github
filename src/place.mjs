// Which painted scene stands for where the duck is.
const WORDS = [
  ['falls', /\b(falls|waterfalls?|cascades?)\b/i],
  ['coast', /\b(sea|ocean|coast|beach|cape|harbou?r|bay|shore|lighthouse|tide|waves?|estuary|fjord)\b/i],
  ['town', /\b(town|city|village|square|street|market|cathedral|church|bells?|tower|bridge|rooftops?|plaza)\b/i],
  ['forest', /\b(forest|woods?|trees?|cedars?|pines?|oaks?|mountains?|pass|hills?|valley|moss)\b/i],
];
const GROUND = [
  ['coast', ['coastal', 'beach']],
  ['forest', ['forest', 'mountain']],
  ['town', ['urban', 'cobblestone']],
];

export function sceneFor({ watch = '', stageName = '', terrain = [] }) {
  const named = (text) => WORDS.find(([, words]) => words.test(text))?.[0];
  return named(watch) ?? named(stageName) ?? GROUND.find(([, types]) => types.some((t) => terrain.includes(t)))?.[0] ?? 'forest';
}

/** What lies under a stage, by the names open-pilgrimages gives the ends of each stretch. */
export function groundAt(stages, name) {
  const stretch = stages.find((s) => s.end.name.en === name) ?? stages.find((s) => s.start.name.en === name);
  return stretch?.terrainTypes ?? [];
}
