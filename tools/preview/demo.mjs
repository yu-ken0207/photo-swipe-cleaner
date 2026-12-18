// Records the raw demo videos: the real app in a browser with the fake photo library, driven by
// real drags and taps, with a finger dot drawn where the pointer is.
//
//   node tools/preview/demo.mjs --photos DIR [--browser PATH] [--skip-build]
//
// Output: tools/preview/out/demo/<lang>/raw.mp4 and marks.json (seconds at which each step starts),
// which tools/preview/demo-compose.sh uses for the frame, captions and cuts.
import { execFileSync } from 'node:child_process';
import { copyFileSync, createReadStream, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = join(ROOT, 'tools/preview/out');
const SITE = join(OUT, 'site');
const DEMO = join(OUT, 'demo');
const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const photoDir = opt('--photos');
const browserPath = opt('--browser') ?? process.env.PICCRUSH_BROWSER;
if (!photoDir) throw new Error('Give the pictures with --photos DIR');

const W = 440;
const H = 956;
const RUNS = [
  { lang: 'en', locale: 'en-US', start: 'Start', keep: 'Keep', del: 'Delete', pending: / to delete$/, confirm: /^Delete \d+/, home: 'Back to home', privacy: 'Privacy', close: 'Close', screenshots: /^Screenshots/, testNote: 'Test build: this unlocks right away. No charge.', buy: /^Unlock/, out: "Today's free photos are done" },
  { lang: 'zh', locale: 'zh-TW', start: '開始整理', keep: '留下', del: '刪除', pending: /^待刪除 \d+ 張$/, confirm: /^刪除 \d+ 張/, home: '回首頁', privacy: '隱私', close: '關閉', screenshots: /^截圖/, testNote: /^測試版/, buy: /^一次買斷/, out: '今天的免費張數用完了' },
];

if (!args.includes('--skip-build') || !existsSync(SITE)) {
  execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', SITE, '--clear'], {
    cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, PICCRUSH_PREVIEW: '1' },
  });
}
const photos = readdirSync(photoDir).filter((f) => /^\d{2}\.jpg$/.test(f)).sort();
mkdirSync(join(SITE, 'store-photos'), { recursive: true });
for (const f of photos) copyFileSync(join(photoDir, f), join(SITE, 'store-photos', f));

const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };
const server = createServer((req, res) => {
  const path = join(SITE, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const file = path.startsWith(SITE) && existsSync(path) && statSync(path).isFile() ? path : join(SITE, 'index.html');
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch(browserPath ? { executablePath: browserPath } : {});

// A translucent finger dot that follows the mouse while it is pressed, and a ring on each tap
const finger = () => {
  addEventListener('dragstart', (e) => e.preventDefault(), true);
  addEventListener('DOMContentLoaded', () => {
    const dot = document.createElement('div');
    dot.style.cssText = 'position:fixed;left:0;top:0;width:60px;height:60px;margin:-30px 0 0 -30px;border-radius:50%;'
      + 'background:rgba(30,30,30,.45);border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.25);'
      + 'pointer-events:none;z-index:99999;opacity:0;transition:opacity .12s,transform .12s;transform:scale(.8)';
    document.body.appendChild(dot);
    let x = 0, y = 0;
    addEventListener('mousemove', (e) => { x = e.clientX; y = e.clientY; dot.style.left = x + 'px'; dot.style.top = y + 'px'; }, true);
    addEventListener('mousedown', () => { dot.style.opacity = '1'; dot.style.transform = 'scale(1)'; }, true);
    addEventListener('mouseup', () => { dot.style.opacity = '0'; dot.style.transform = 'scale(.8)'; }, true);
  });
};

for (const run of RUNS) {
  const dir = join(DEMO, run.lang);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: W, height: H }, deviceScaleFactor: 2, locale: run.locale,
  });
  const page = await context.newPage();
  // Page screencast keeps the 2x pixels (recordVideo draws a 1x page into the corner of a 2x video)
  const frames = join(dir, 'frames');
  mkdirSync(frames);
  const cdp = await context.newCDPSession(page);
  const shots = [];
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const file = `${String(shots.length).padStart(5, '0')}.jpg`;
    writeFileSync(join(frames, file), Buffer.from(data, 'base64'));
    shots.push({ file, t: metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await page.addInitScript(finger);
  await page.goto(`${base}/?photos=${photos.length}`);
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W * 2, maxHeight: H * 2 });
  const t0 = Date.now();
  const marks = {};
  const mark = (name) => { marks[name] = (Date.now() - t0) / 1000; console.log(run.lang, name, marks[name].toFixed(1)); };
  const wait = (ms) => page.waitForTimeout(ms);
  const pointer = async (x, y) => page.mouse.move(x, y, { steps: 10 });
  const tap = async (locator) => {
    const box = await locator.boundingBox({ timeout: 8000 }).catch(async (e) => { await page.screenshot({ path: join(dir, 'error.png') }); throw e; });
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    await pointer(x, y);
    await wait(150);
    await page.mouse.down();
    await wait(120);
    await page.mouse.up();
  };
  const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' }).first();
  // A swipe the way a thumb does it: press, speed up, let go past the threshold
  const swipe = async (dir) => {
    const x = W / 2, y = H * 0.45;
    await pointer(x, y);
    await page.mouse.down();
    await wait(120);
    for (let i = 1; i <= 20; i++) {
      await page.mouse.move(x + dir * 11 * i, y + i, { steps: 1 });
      await wait(28);
    }
    await page.mouse.up();
    await wait(500);
  };
  const q = `photos=${photos.length}`;

  // Part 1 (the README loop): swipe a round, review, delete, see the space
  await page.goto(`${base}/?${q}`);
  await wait(1500);
  mark('home');
  await wait(900);
  await tap(button(run.start));
  await wait(700);
  mark('swipe');
  for (const d of [-1, 1, -1, -1]) await swipe(d);
  mark('swipeEnd');
  await tap(button(run.pending));
  await wait(300);
  await wait(900);
  mark('review');
  await wait(1300);
  await tap(button(run.confirm));
  await wait(400);
  mark('done');
  await wait(2600);
  mark('loopEnd');

  // Part 2 (the full video): groups after the unlock, and the privacy page
  await tap(button(run.home));
  await wait(1200);
  mark('privacy');
  await tap(button(run.privacy));
  await wait(2800);
  await tap(button(run.close));
  await wait(800);
  mark('privacyEnd');
  await page.goto(`${base}/?${q}&used=2`);
  await wait(800);
  await tap(button(run.start));
  await wait(400);
  for (let i = 0; (await button(run.out).count()) === 0 && i < 60; i++) {
    await button(run.keep).click({ timeout: 1000 }).catch(() => {});
    await wait(150);
  }
  await wait(700);
  await tap(button(run.out));
  await wait(500);
  await page.getByText(run.testNote).evaluate((el) => (el.style.visibility = 'hidden'));
  mark('unlock');
  await wait(2200);
  await tap(button(run.buy));
  await wait(500);
  await tap(button(run.close));
  mark('groups');
  await wait(2200);
  await tap(button(run.screenshots));
  await wait(800);
  for (const d of [-1, -1, 1]) await swipe(d);
  await wait(600);
  mark('end');

  await cdp.send('Page.stopScreencast');
  await context.close();
  // Frames arrive only when the page changes: hold each one until the next
  const start = t0 / 1000;
  const list = shots.map((f, i) => `file 'frames/${f.file}'\nduration ${Math.max(0.001, (shots[i + 1]?.t ?? f.t + 0.5) - f.t).toFixed(4)}`);
  const lead = Math.max(0, shots[0].t - start);
  writeFileSync(join(dir, 'frames.txt'), `ffconcat version 1.0\nfile 'frames/${shots[0].file}'\nduration ${lead.toFixed(4)}\n${list.join('\n')}\nfile 'frames/${shots.at(-1).file}'\n`);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-i', join(dir, 'frames.txt'), '-vf', 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', join(dir, 'raw.mp4')]);
  rmSync(frames, { recursive: true });
  writeFileSync(join(dir, 'marks.json'), JSON.stringify(marks, null, 2));
}
await browser.close();
server.close();
