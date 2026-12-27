// The day's facts, each read from its own source and reduced to what the page shows.
import { daysBetween } from './calendar.mjs';

const FRESH_DAYS = 7, WISHES = 3, WISH_LENGTH = 42, MONTHS_ON_A_SEAL = 8;

export const freshWalks = (notes, today) => notes
  .filter((n) => { const age = daysBetween(n.date, today); return age >= 0 && age < FRESH_DAYS; })
  .reduce((sum, n) => sum + n.walks, 0);

export const countedOn = (notes, today) => notes.some((n) => n.date === today && n.walks > 0);

export function lakeLanterns({ open, kept }, moon) {
  if (moon === null) return [];
  const tonight = open.moon === moon ? open.lanterns.map((l) => [l.u, l.v]) : [];
  return tonight.length ? tonight : kept[moon] ?? [];
}

export const parseQuestions = (yaml) => [...yaml.matchAll(/^\s*- text: ("(?:[^"\\]|\\.)*")\s*$/gm)].map((m) => JSON.parse(m[1]));

export const questionOn = (questions, today) => questions[daysBetween('1970-01-01', today) % questions.length];

function wishFrom(body) {
  const words = body
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s*@[\w-]+/g, '')
    .replace(/[*_`#>[\]()~|<]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (words.length <= WISH_LENGTH) return words;
  return `${words.slice(0, WISH_LENGTH).replace(/\s+\S*$/, '')}…`;
}

export function wishesFrom(comments, owners) {
  const loved = (c) => c.reactionGroups.some((g) => g.content === 'HEART' && g.reactors.nodes.some((n) => owners.includes(n.login)));
  return comments
    .filter(loved)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((c) => wishFrom(c.body))
    .filter(Boolean)
    .slice(0, WISHES);
}

/** Keeps only what will be shown: the rest of the thread is not ours to republish. */
export const answersFrom = ({ url, comments }, owners) => ({ url, wishes: wishesFrom(comments.nodes, owners) });

export function tendedDays(log) {
  const dates = log.trim().split('\n').filter(Boolean);
  const months = new Set([...new Set(dates.map((d) => d.slice(0, 7)))].sort().slice(-MONTHS_ON_A_SEAL));
  const days = {};
  for (const d of dates.sort()) if (months.has(d.slice(0, 7))) days[d] = (days[d] ?? 0) + 1;
  return days;
}

export function duckFrom({ duck, entries }) {
  return { route: duck.route, stageName: duck.stageName, watch: duck.watch, line: entries[0]?.paragraphs.join(' ') ?? '' };
}

// A source that fails is answered from the last good run; with nothing to remember, the run stops and yesterday's page stays up.
export async function recall(sources, lastGood, warn = console.warn) {
  const read = async ([name, load]) => {
    try {
      return [name, await load()];
    } catch (error) {
      if (!(name in lastGood)) throw new Error(`${name}: ${error.message}`, { cause: error });
      warn(`${name} failed (${error.message}); using the last good answer`);
      return [name, lastGood[name]];
    }
  };
  return Object.fromEntries(await Promise.all(Object.entries(sources).map(read)));
}
