import { TILES, W } from './geometry.mjs';
import { STATIONS } from './stations.mjs';

const SITE = 'https://walktalkmeditate.org', DISCUSSIONS = 'https://github.com/orgs/walktalkmeditate/discussions';
const attribute = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/\s+/g, ' ');

/** The whole profile page. The tiles touch, so nothing may stand between one link and the next. */
export function profileReadme({ question, duckLine, wishes, questionUrl = DISCUSSIONS }, images) {
  const scenes = {
    threshold: [SITE, 'walk · talk · meditate. A red gate under tonight’s moon, and a pilgrim setting out.'],
    place: ['https://pilgrimapp.org/walk', duckLine],
    talk: [questionUrl, `Today’s question: ${question}${wishes.length ? ` Wishes on the trees: ${wishes.join('; ')}.` : ''}`],
    lake: [`${SITE}/meditate/`, 'The moon in a lake. Breathe in, breathe out. Stay for three breaths.'],
    horizon: [`${SITE}/first-walk/`, 'Go for a walk.'],
  };
  const tile = (name) => {
    const station = STATIONS[name], [href, alt] = station ? [station.url, `${name}: ${station.lines.join(' ')}`] : scenes[name];
    return `<a href="${href}"><picture><source media="(prefers-color-scheme: dark)" srcset="${images}${name}-night.svg"><img alt="${attribute(alt)}" src="${images}${name}-day.svg" width="${Math.round((TILES[name][2] / W) * 100)}%" align="top"></picture></a>`;
  };
  return `<p align="center">${Object.keys(TILES).map(tile).join('')}</p>

<details><summary>the path in plain words</summary>

${Object.values(STATIONS).map(({ id, url, lines }) => `- [${id}](${url}): ${lines.join(' ')}`).join('\n')}

</details>
`;
}
