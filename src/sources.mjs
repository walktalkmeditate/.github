// Where each fact comes from. Everything read here is public.
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { duckFrom, gatherWishes, parseQuestions, recallEach, stillAfloat, tendedDays } from './facts.mjs';
import { groundAt } from './place.mjs';
import { STATIONS } from './stations.mjs';

const run = promisify(execFile), PATIENCE_MS = 20_000, CLONE_PATIENCE_MS = 90_000;
const RAW = 'https://raw.githubusercontent.com/walktalkmeditate', WALKS = 'https://walk.pilgrimapp.org/api';
const QUESTION_FILES = ['walking', 'evening', 'solo', 'morning'];

async function get(url, options = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(PATIENCE_MS) });
  if (!response.ok) throw new Error(`${response.status} from ${new URL(url).host}`);
  return response;
}
const json = async (url, options) => (await get(url, options)).json();

async function walks(before) {
  const [{ notes, lanterns: kept }, open] = await Promise.all([json(`${WALKS}/moon`), json(`${WALKS}/lanterns`)]);
  return stillAfloat({ notes, kept, open }, before);
}

async function questions() {
  const files = await Promise.all(QUESTION_FILES.map(async (f) => (await get(`${RAW}/walktalkmeditate/main/src/content/questions/${f}.yaml`)).text()));
  const list = files.flatMap(parseQuestions);
  if (!list.length) throw new Error('no questions found');
  return list;
}

async function duck() {
  const feed = await json(`${RAW}/rubberduck-walk/main/feed.json`), at = duckFrom(feed);
  if (!at.line) throw new Error('the duck said nothing');
  return { ...at, terrain: await terrainOf(at) };
}
// The ground under a stage is only a hint, so not finding it is no failure.
async function terrainOf({ route, stageName }) {
  try {
    const { sections } = await json(`${RAW}/rubberduck-walk/main/routes/${route}.json`);
    const stages = (await Promise.all(sections.map((s) => json(`${RAW}/open-pilgrimages/main/routes/${s}/stages.json`)))).flatMap((s) => s.stages);
    return groundAt(stages, stageName);
  } catch (error) {
    console.warn(`the ground under ${stageName} is unknown (${error.message})`);
    return [];
  }
}

// Only the dates are wanted, so nothing but the commits is fetched.
async function tended(before) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tended-'));
  const read = async (id) => {
    const repo = path.join(dir, id);
    await run('git', ['clone', '--quiet', '--bare', '--filter=tree:0', '--single-branch', `${STATIONS[id].url}.git`, repo], { env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, timeout: CLONE_PATIENCE_MS });
    return tendedDays((await run('git', ['-C', repo, 'log', '--format=%cs'], { maxBuffer: 1e8, timeout: PATIENCE_MS })).stdout);
  };
  try {
    return await recallEach(Object.keys(STATIONS), read, before);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

const THREAD = `query($number: Int!, $before: String) { repository(owner: "walktalkmeditate", name: "walktalkmeditate") { discussion(number: $number) { url comments(last: 100, before: $before) {
  pageInfo { hasPreviousPage startCursor } nodes { body createdAt reactionGroups { content reactors(first: 50) { nodes { ... on User { login } } } } } } } } }`;
/** Only hearted answers leave here: what is remembered is published, and the rest of the thread is not ours to repeat. */
async function answers(number, token, owners) {
  if (!number) return { wishes: [] };
  let url;
  const readPage = async (before) => {
    const { data, errors } = await json('https://api.github.com/graphql', { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify({ query: THREAD, variables: { number, before } }) });
    if (errors) throw new Error(errors[0].message);
    ({ url } = data.repository.discussion);
    return data.repository.discussion.comments;
  };
  const wishes = await gatherWishes(readPage, owners);
  return { url, wishes };
}

/** @param before what the last good run was told, for the sources that build on it */
export const sources = ({ discussion, token, owners, before = {} }) => ({
  walks: () => walks(before.walks), questions, duck, tended: () => tended(before.tended), answers: () => answers(discussion, token, owners),
});
