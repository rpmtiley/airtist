#!/usr/bin/env node
// watch.mjs — watch an HTML piece run in real time.
//
// Starts headless Chrome with its debugging port open, loads the piece from
// its file, and looks at it at a steady interval while it plays. Each look
// saves a screenshot and reads `window.piece` (the state a piece exposes).
// Console messages and uncaught errors from the page are printed as they
// happen. At the end the frames are joined into a contact sheet, and into a
// short clip when --clip is given.
//
// Usage:
//   node tools/watch.mjs pieces/004-map-lichen --out <dir> [options]
//
//   --out DIR       where frames, sheet.png and clip.mp4 go (use the scratchpad)
//   --seconds N     how long to watch (default 12)
//   --every N       seconds between looks (default 2)
//   --query STR     query string for the piece, e.g. "s=40"
//   --size WxH      window size (default 1200x800)
//   --clip          also write clip.mp4 from frames taken 10 times a second
//
// Needs Node 22+, Google Chrome, and ImageMagick (`magick`) for the sheet;
// `ffmpeg` for the clip. Output is for looking only and stays out of the repo.

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf('--' + name); return i < 0 ? fallback : args[i + 1]; };
const flag = name => args.includes('--' + name);
const target = args[0];                     // the piece comes first
const out = opt('out');
if (!target || target.startsWith('--') || !out) {
  console.error('usage: node tools/watch.mjs <piece folder or index.html> --out <dir> [--seconds N] [--every N] [--query STR] [--size WxH] [--clip]');
  process.exit(2);
}
const seconds = parseFloat(opt('seconds', '12')), every = parseFloat(opt('every', '2'));
const [width, height] = opt('size', '1200x800').split('x').map(Number);
const clip = flag('clip'), query = opt('query', '');

let file = path.resolve(target);
if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
if (!fs.existsSync(file)) { console.error('no such piece: ' + file); process.exit(2); }
const url = pathToFileURL(file).href + (query ? '?' + query.replace(/^\?/, '') : '');

fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) if (/^(look|clip)\d+\.png$|^sheet\.png$|^clip\.mp4$/.test(f)) fs.rmSync(path.join(out, f));
const profile = fs.mkdtempSync(path.join(path.resolve(out), 'chrome-'));

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
  `--window-size=${width},${height}`, '--disable-extensions', '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const finish = async code => {
  const gone = new Promise(r => chrome.once('exit', r));
  chrome.kill(); await Promise.race([gone, sleep(3000)]);
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
  process.exit(code);
};

// Chrome writes the port it chose into its profile folder.
let port;
for (let i = 0; i < 80 && !port; i++) {
  try { port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { await sleep(125); }
}
if (!port) { console.error('Chrome did not start'); await finish(1); }
let tabs;
for (let i = 0; i < 40 && !tabs; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(125); } }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = bad; });

let id = 0, problems = 0;
const pending = new Map();
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id) { pending.get(m.id)?.(m.result ?? {}); pending.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') {
    problems++;
    const d = m.params.exceptionDetails;
    console.log(`ERROR  ${d.exception?.description ?? d.text}  (line ${d.lineNumber + 1})`);
  } else if (m.method === 'Runtime.consoleAPICalled') {
    if (m.params.type === 'error') problems++;
    console.log(`console.${m.params.type}  ${m.params.args.map(a => a.value ?? a.description ?? '').join(' ')}`);
  } else if (m.method === 'Network.loadingFailed' && !m.params.canceled) {
    problems++;
    console.log(`LOAD FAILED  ${m.params.errorText}`);
  }
};
const send = (method, params = {}) => new Promise(r => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const shoot = async name => {
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(out, name), Buffer.from(shot.data, 'base64'));
};

await send('Runtime.enable'); await send('Network.enable'); await send('Page.enable');
await send('Page.navigate', { url });
console.log('watching ' + url);
await sleep(1000);

const t0 = Date.now(), looks = [];
let nextLook = 0, nextClip = 0, clipFrames = 0;
while (true) {
  const t = (Date.now() - t0) / 1000;
  if (t >= nextLook) {
    const name = `look${String(looks.length).padStart(3, '0')}.png`;
    const state = await send('Runtime.evaluate', { expression: 'JSON.stringify(window.piece ?? null)', returnByValue: true });
    await shoot(name);
    looks.push(name);
    console.log(`${t.toFixed(1).padStart(6)}s  ${name}  piece = ${String(state.result?.value).slice(0, 240)}`);
    nextLook += every;
  }
  if (clip && t >= nextClip) { await shoot(`clip${String(clipFrames++).padStart(4, '0')}.png`); nextClip += 0.1; }
  if (t >= seconds) break;
  await sleep(clip ? 15 : 50);
}
ws.close();

const cols = Math.min(4, looks.length);
const sheet = spawnSync('magick', ['montage', ...looks.map(n => path.join(out, n)), '-tile', `${cols}x`, '-geometry', '600x+4+4', path.join(out, 'sheet.png')]);
console.log(sheet.status === 0 ? 'sheet  ' + path.join(path.resolve(out), 'sheet.png') : 'sheet failed: ' + (sheet.stderr ?? sheet.error));
if (clip) {
  const fps = (clipFrames / seconds).toFixed(2);
  const made = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', fps, '-i', path.join(out, 'clip%04d.png'),
    '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', path.join(out, 'clip.mp4')]);
  console.log(made.status === 0 ? `clip   ${path.join(path.resolve(out), 'clip.mp4')}  (${clipFrames} frames at ${fps} fps)` : 'clip failed: ' + made.stderr);
  for (let k = 0; k < clipFrames; k++) fs.rmSync(path.join(out, `clip${String(k).padStart(4, '0')}.png`));
}
console.log(problems ? `${problems} problem(s) reported by the page` : 'the page reported no errors');
await finish(problems ? 1 : 0);
