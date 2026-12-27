// Where each fact comes from. Everything read here is public.
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { answersFrom, duckFrom, parseQuestions, tendedDays } from './facts.mjs';
import { STATIONS } from './stations.mjs';

const run = promisify(execFile), PATIENCE_MS = 20_000;
const RAW = 'https://raw.githubusercontent.com/walktalkmeditate', WALKS = 'https://walk.pilgrimapp.org/api';
const QUESTION_FILES = ['walking', 'evening', 'solo', 'morning'];

async function get(url, options = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(PATIENCE_MS) });
  if (!response.ok) throw new Error(`${response.status} from ${new URL(url).host}`);
  return response;
}
const json = async (url, options) => (await get(url, options)).json();

async function walks() {
  const [{ notes, lanterns: kept }, open] = await Promise.all([json(`${WALKS}/moon`), json(`${WALKS}/lanterns`)]);
  return { notes, kept, open };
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
  return { ...at, terrain: at.watch ? [] : await terrainOf(at) };
}
// The ground under a stage only matters when the duck is not watching anything.
async function terrainOf({ route, stageName }) {
  try {
    const { sections } = await json(`${RAW}/rubberduck-walk/main/routes/${route}.json`);
    const stages = (await Promise.all(sections.map((s) => json(`${RAW}/open-pilgrimages/main/routes/${s}/stages.json`)))).flatMap((s) => s.stages ?? s);
    return stages.find((s) => [s.name, s.start?.name, s.end?.name].some((n) => (n?.en ?? n) === stageName))?.terrainTypes ?? [];
  } catch {
    return [];
  }
}

// Only the dates are wanted, so nothing but the commits is fetched.
async function tended() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tended-'));
  const read = async (id) => {
    const repo = path.join(dir, id);
    await run('git', ['clone', '--quiet', '--bare', '--filter=tree:0', '--single-branch', `${STATIONS[id].url}.git`, repo], { env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
    return [id, tendedDays((await run('git', ['-C', repo, 'log', '--format=%cs'], { maxBuffer: 1e8 })).stdout)];
  };
  try {
    return Object.fromEntries(await Promise.all(Object.keys(STATIONS).map(read)));
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

const HEARTED = `query($number: Int!) { repository(owner: "walktalkmeditate", name: "walktalkmeditate") { discussion(number: $number) { url comments(last: 100) { nodes {
  body createdAt reactionGroups { content reactors(first: 50) { nodes { ... on User { login } } } } } } } } }`;
async function answers(number, token, owners) {
  if (!number) return { wishes: [] };
  const { data, errors } = await json('https://api.github.com/graphql', { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify({ query: HEARTED, variables: { number } }) });
  if (errors) throw new Error(errors[0].message);
  return answersFrom(data.repository.discussion, owners);
}

export const sources = ({ discussion, token, owners }) => ({ walks, questions, duck, tended, answers: () => answers(discussion, token, owners) });
