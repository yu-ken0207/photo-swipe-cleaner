// Takes the raw App Store screenshots: the real app in a browser at the 6.9-inch iPhone size (1320 x 2868),
// with your own pictures in the fake photo library instead of the drawn landscapes.
//
//   npm run store-shots -- --photos DIR [--browser PATH] [--skip-build]
//
// DIR holds 01.jpg, 02.jpg, ... (3:4 portrait works best). The third one is the card being swiped left.
// Output: tools/preview/out/store/en and tools/preview/out/store/zh, one PNG per screen, ready for captions.
import { execFileSync } from 'node:child_process';
import { copyFileSync, createReadStream, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = join(ROOT, 'tools/preview/out');
const SITE = join(OUT, 'site');
const STORE = join(OUT, 'store');
const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const photoDir = opt('--photos');
const browserPath = opt('--browser') ?? process.env.PICCRUSH_BROWSER;
if (!photoDir) throw new Error('Give the pictures with --photos DIR');

const W = 440;
const H = 956;
const RUNS = [
  { lang: 'en', locale: 'en-US', start: 'Start', del: 'Delete', keep: 'Keep', confirm: /^Delete \d+/, home: 'Back to home', privacy: 'Privacy', close: 'Close', out: "Today's free photos are done", testNote: 'Test build: this unlocks right away. No charge.', buy: /^Unlock/ },
  { lang: 'zh', locale: 'zh-TW', start: '開始整理', del: '刪除', keep: '留下', confirm: /^刪除 \d+ 張/, home: '回首頁', privacy: '隱私', close: '關閉', out: '今天的免費張數用完了', testNote: /^測試版/, buy: /^一次買斷/ },
];

if (!args.includes('--skip-build') || !existsSync(SITE)) {
  execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', SITE, '--clear'], {
    cwd: ROOT,
    stdio: ['ignore', 'ignore', 'inherit'],
    env: { ...process.env, PICCRUSH_PREVIEW: '1' },
  });
}
const photos = readdirSync(photoDir).filter((f) => /^\d{2}\.jpg$/.test(f)).sort();
if (photos.length < 3) throw new Error(`${photoDir} needs at least 01.jpg to 03.jpg`);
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

for (const run of RUNS) {
  const dir = join(STORE, run.lang);
  mkdirSync(dir, { recursive: true });
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 3, locale: run.locale, hasTouch: false });
  const page = await context.newPage();
  await page.addInitScript(() => addEventListener('dragstart', (e) => e.preventDefault(), true));
  const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' });
  const shot = async (name) => {
    await page.waitForTimeout(800);
    await page.screenshot({ path: join(dir, `${name}.png`) });
    console.log(run.lang, name);
  };
  const q = `photos=${photos.length}`;

  // 1 swiping: the third picture dragged to the left
  await page.goto(`${base}/?${q}`);
  await page.waitForTimeout(1200);
  await button(run.start).click();
  await page.waitForTimeout(800);
  await button(run.keep).click();
  await page.waitForTimeout(400);
  await button(run.keep).click();
  await page.waitForTimeout(600);
  await page.mouse.move(W / 2, H / 2);
  await page.mouse.down();
  await page.mouse.move(W / 2 - 70, H / 2, { steps: 5 });
  await page.mouse.move(W / 2 - 120, H / 2 + 6, { steps: 8 });
  await shot('1-swipe');
  await page.mouse.up();
  await page.waitForTimeout(500);
  // Delete two in three until the round ends, so the To delete list is full
  for (let i = 3; (await button(run.keep).count()) > 0 && i < 40; i++) {
    await button(i % 3 ? run.del : run.keep).click();
    await page.waitForTimeout(330);
  }
  await page.waitForTimeout(800);
  await shot('2-pending');
  await button(run.confirm).click();
  await page.waitForTimeout(1000);
  await shot('3-done');
  await button(run.home).click();
  await page.waitForTimeout(800);
  await button(run.privacy).click();
  await page.waitForTimeout(500);
  await shot('5-privacy');

  // 6 unlock: the last free round of day one, kept to the end
  await page.goto(`${base}/?${q}&used=2`);
  await page.waitForTimeout(1000);
  await button(run.start).click();
  await page.waitForTimeout(600);
  for (let i = 0; (await button(run.keep).count()) > 0 && i < 40; i++) {
    await button(run.keep).click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(300);
  }
  await page.waitForTimeout(900);
  await button(run.out).click();
  await page.waitForTimeout(600);
  // The preview has no store, so it shows a test-build note that the real app does not
  await page.getByText(run.testNote).evaluate((el) => (el.style.visibility = 'hidden'));
  await shot('6-unlock');
  // 4 home after buying: the groups open, with how many photos each has
  await button(run.buy).click();
  await page.waitForTimeout(500);
  await button(run.close).click();
  await page.waitForTimeout(1000);
  await shot('4-home');
  await context.close();
}
await browser.close();
server.close();
