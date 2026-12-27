// Looks for the page showing through between tiles, in Safari's engine, at phone to desktop widths.
// Needs a Mac with swiftc and ImageMagick, and a day built by `npm run preview`. usage: npm run check:seams [-- .cache/preview]
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { promisify } from 'node:util';
import { TILES, W, Y } from '../src/geometry.mjs';

const run = promisify(execFile), root = path.resolve(import.meta.dirname, '..');
const dir = path.resolve(process.argv[2] ?? path.join(root, '.cache/preview')), work = path.join(root, '.cache/seams'), shooter = path.join(work, 'safari-shot');
const WIDTHS = [390, 820, 939, 1000], ROWS = { r1: Y.r1, t1: Y.t1, m1: Y.m1 }, ABOVE = 40, VISIBLE_GAP = 0.02;
const layout = (width) => ({ content: Math.min(width, 940) - 48, left: (width - Math.min(width, 940)) / 2 + 24, top: 28 });

const page = (gap) => `<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0;background:#f0f}::-webkit-scrollbar{display:none}main{box-sizing:border-box;max-width:940px;margin:0 auto;padding:28px 24px 1200px}</style><main><p align="center" style="margin:0">${Object.entries(TILES).map(([name, [, , w]]) => `<a><img src="${name}-night.svg${gap ? '?gap' : ''}" width="${Math.round((w / W) * 100)}%" align="top"></a>`).join('')}</p></main>`;
const server = http.createServer((request, response) => {
  const { pathname, search } = new URL(request.url, 'http://localhost');
  if (!pathname.endsWith('.svg')) return response.writeHead(200, { 'content-type': 'text/html' }).end(page(search === '?gap'));
  const svg = fs.readFileSync(path.join(dir, path.basename(pathname)), 'utf8');
  return response.writeHead(200, { 'content-type': 'image/svg+xml' }).end(search ? svg.replace(' preserveAspectRatio="none"', '') : svg);
});

async function gapAt(base, search, width, row) {
  const { content, left, top } = layout(width), shot = path.join(work, `${search ? 'gap' : 'now'}-${width}-${row}.png`);
  await run(shooter, [`${base}/${search}`, shot, String(Math.floor(top + (ROWS[row] * content) / W) - ABOVE), String(width)]);
  const scale = Number((await run('magick', ['identify', '-format', '%w', shot])).stdout) / width, px = (n) => Math.round(n * scale);
  const area = `${px(content - 8)}x${px((330 * content) / W)}+${px(left + 4)}+${px(ABOVE / 2)}`;
  return Number((await run('magick', [shot, '-crop', area, '+repage', '-alpha', 'off', '-fx', 'max(0,min(r,b)-g-0.12)', '-format', '%[fx:maxima]', 'info:'])).stdout);
}

fs.mkdirSync(work, { recursive: true });
await run('swiftc', ['-O', path.join(import.meta.dirname, 'safari-shot.swift'), '-o', shooter]);
await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
const base = `http://127.0.0.1:${server.address().port}`;
const all = Object.keys(ROWS).flatMap((row) => WIDTHS.map((width) => [width, row]));
const [control, ...gaps] = await Promise.all([gapAt(base, '?gap', 1000, 'm1'), ...all.map(([width, row]) => gapAt(base, '', width, row))]);
server.close();

all.forEach(([width, row], i) => console.log(`${width}px ${row}: ${gaps[i] > VISIBLE_GAP ? `gap ${gaps[i].toFixed(2)}` : 'joined'}`));
if (control <= VISIBLE_GAP) throw new Error('the check cannot see a gap that is known to be there, so its answer means nothing');
if (gaps.some((g) => g > VISIBLE_GAP)) throw new Error('the page shows between tiles');
