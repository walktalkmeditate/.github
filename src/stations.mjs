// The projects along the path: a character for the seal, and two short lines.
const ORG = 'walktalkmeditate';
const LIST = [
  ['pilgrim-ios', '歩', ['the walking app,', 'for iPhone']],
  ['pilgrim-android', '旅', ['the walking app,', 'for Android']],
  ['open-pilgrimages', '路', ['the old roads,', 'as open data']],
  ['pilgrim-landing', '門', ['pilgrimapp.org,', 'a page to walk down']],
  ['pilgrim-viewer', '見', ['see a walk again,', 'in your browser']],
  ['pilgrim-obsidian', '記', ['bring your walks', 'into your notes']],
  ['talk-cli', '話', ['say it aloud, keep it', 'in a quiet file']],
  ['pilgrim-podcast', '聴', ['real voices', 'from the path']],
  ['circle', '輪', ['small walks that', 'begin in silence']],
  ['walktalkmeditate', '道', ['the practice itself,', 'and its questions']],
  ['meditate-cli', '静', ['breathe, right there', 'in your terminal']],
  ['pulse', '息', ['a seal drawn from', 'your heart and breath']],
];
export const STATIONS = Object.fromEntries(LIST.map(([id, kanji, lines]) => [id, { id, kanji, lines, url: `https://github.com/${ORG}/${id}` }]));

// The duck has its own scene and is not explained; the others are not places to visit.
const NO_STATION = ['.github', 'homebrew-tap', 'rubberduck-walk', 'scroll'];

export const stationless = (repos) => repos
  .filter((r) => !r.fork && !r.archived && !STATIONS[r.name] && !NO_STATION.includes(r.name))
  .map((r) => r.name);
