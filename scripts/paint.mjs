// Paints both versions of the scroll in headless Chrome and hands back every tile's slice.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), LIMIT_MS = 120_000;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };
const CHROMES = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'];

export function chromePath() {
  const found = process.env.CHROME ?? CHROMES.find((c) => fs.existsSync(c));
  if (!found) throw new Error('Chrome was not found; set CHROME to its path');
  return found;
}

const bodyOf = async (request) => { const parts = []; for await (const part of request) parts.push(part); return Buffer.concat(parts); };

/** @returns {Promise<Map<string, Buffer>>} webp images keyed like `lake-night` */
export function paint(job) {
  const slices = new Map(), browsers = [], waiting = new Set(['day', 'night']);
  return new Promise((resolve, reject) => {
    const finish = (settle, value) => { clearTimeout(timer); browsers.forEach((b) => b.kill()); server.close(); server.closeAllConnections(); settle(value); };
    const timer = setTimeout(() => finish(reject, new Error('painting took too long')), LIMIT_MS);
    const server = http.createServer(async (request, response) => {
      const { pathname } = new URL(request.url, 'http://localhost');
      if (request.method === 'POST') {
        const body = await bodyOf(request), [, kind, name] = pathname.split('/');
        response.end();
        if (kind === 'slice') slices.set(path.basename(name, '.webp'), body);
        if (kind === 'failed') finish(reject, new Error(body.toString()));
        if (kind === 'done' && waiting.delete(name) && !waiting.size) finish(resolve, slices);
        return;
      }
      if (pathname === '/job.json') { response.end(JSON.stringify(job)); return; }
      const file = path.join(ROOT, pathname);
      if (!/^\/(paint|src)\//.test(pathname) || !fs.existsSync(file) || !TYPES[path.extname(file)]) { response.writeHead(404).end(); return; }
      response.writeHead(200, { 'content-type': TYPES[path.extname(file)] });
      fs.createReadStream(file).pipe(response);
    });
    server.listen(0, '127.0.0.1', () => {
      for (const time of waiting) {
        const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'scroll-')), page = `http://127.0.0.1:${server.address().port}/paint/index.html#${time}`;
        browsers.push(spawn(chromePath(), ['--headless=new', '--disable-gpu', '--no-first-run', '--no-sandbox', `--user-data-dir=${profile}`, page], { stdio: 'ignore' }).on('error', (e) => finish(reject, e)));
      }
    });
  });
}
