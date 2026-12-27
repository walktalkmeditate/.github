// Shows any day in the browser, as GitHub lays it out.
// usage: npm run preview -- [--date=YYYY-MM-DD] [--watch="the sea"] [--wish="to walk slowly"]... [--lanterns] [--name=preview]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { recall } from '../src/facts.mjs';
import { sources } from '../src/sources.mjs';
import { STATIONS } from '../src/stations.mjs';

const { values: o } = parseArgs({ options: { date: { type: 'string', default: new Date().toISOString().slice(0, 10) }, watch: { type: 'string' }, wish: { type: 'string', multiple: true, default: [] }, lanterns: { type: 'boolean' }, name: { type: 'string', default: 'preview' } } });
const cache = path.resolve(import.meta.dirname, '../.cache'), dir = path.join(cache, o.name), remembered = path.join(cache, 'said.json');
fs.mkdirSync(dir, { recursive: true });
const today = new Date().toISOString().slice(0, 10), saved = fs.existsSync(remembered) ? JSON.parse(fs.readFileSync(remembered, 'utf8')) : {};
const current = saved.asked === today && Object.keys(STATIONS).every((id) => saved.said.tended[id]);
const said = current ? saved.said : await recall(sources({ discussion: null }), {});
if (!current) fs.writeFileSync(remembered, JSON.stringify({ asked: today, said }));

if (o.watch) said.duck.watch = o.watch;
if (o.wish.length) said.answers.wishes = o.wish;
if (o.lanterns) said.walks.kept = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [i + 333, [[-60, -40], [34, 34], [17, -77], [-30, 60], [78, 40]]]));
fs.writeFileSync(path.join(dir, 'said.json'), JSON.stringify(said));
execFileSync('node', [path.join(import.meta.dirname, 'daily.mjs'), `--date=${o.date}`, `--facts=${dir}/said.json`, `--out=${dir}`, `--readme=${dir}/README.md`, '--images='], { stdio: 'inherit' });

const [tiles] = fs.readFileSync(path.join(dir, 'README.md'), 'utf8').split('<details>');
fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${o.date}</title>
<style>body{margin:0;background:#fff;font:16px/1.5 system-ui}body.night{background:#0d1117}main{box-sizing:border-box;max-width:940px;margin:0 auto;padding:28px 24px 90px}img{max-width:100%;box-sizing:content-box}button{position:fixed;right:14px;bottom:14px;padding:8px 14px;border:1px solid #8886;border-radius:99px}</style>
<main>${tiles.replace(/<source[^>]*>/g, '')}</main><button>day / night</button>
<script>const turn=()=>{const night=document.body.classList.toggle('night');document.querySelectorAll('img').forEach(i=>i.src=i.getAttribute('src').replace(/-(day|night)\\.svg/,night?'-night.svg':'-day.svg'))};document.querySelector('button').onclick=turn;if(location.hash==='#night')turn()</script>`);
console.log(`file://${dir}/index.html`);
