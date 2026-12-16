// Runs the real app in a browser with the fake photo library, plays through a round in each language,
// checks that no text runs past the edge of the screen, and saves the screenshots.
//
//   npm run screens                     check the layout and save screenshots to tools/preview/out/shots
//   npm run screens -- --readme         also rebuild docs/screens.png and docs/screens.zh-TW.png
//   npm run screens -- --browser PATH   use this Chromium or Chrome instead of the one Playwright expects
import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = join(ROOT, 'tools/preview/out');
const SITE = join(OUT, 'site');
const SHOTS = join(OUT, 'shots');

const args = process.argv.slice(2);
const readme = args.includes('--readme');
const browserPath = args.includes('--browser') ? args[args.indexOf('--browser') + 1] : process.env.PICCRUSH_BROWSER;

const RUNS = [
  { name: 'en-393', locale: 'en-US', width: 393, height: 852 },
  { name: 'en-375', locale: 'en-US', width: 375, height: 667 },
  { name: 'zh-393', locale: 'zh-TW', width: 393, height: 852 },
];
const LABELS = {
  'en-US': { nextRound: 'Start the next round', privacy: 'Privacy', addPhotos: 'Add more photos', start: 'Start', del: 'Delete', keep: 'Keep', confirm: /^Delete \d+/, out: "Today's free photos are done", buy: /^Unlock/, keepSwiping: 'Keep swiping', screenshots: /^Screenshots · /, home: 'Back to home' },
  'zh-TW': { nextRound: '繼續下一輪', privacy: '隱私', addPhotos: '加入更多照片', start: '開始整理', del: '刪除', keep: '留下', confirm: /^刪除 \d+ 張/, out: '今天的免費張數用完了', buy: /^一次買斷/, keepSwiping: '繼續整理', screenshots: /^截圖・/, home: '回首頁' },
};
const README_SCREENS = ['home', 'swipe', 'pending', 'done'];

function build() {
  rmSync(OUT, { recursive: true, force: true });
  execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', SITE, '--clear'], {
    cwd: ROOT,
    stdio: ['ignore', 'ignore', 'inherit'],
    env: { ...process.env, PICCRUSH_PREVIEW: '1' },
  });
  mkdirSync(SHOTS, { recursive: true });
}

function serve() {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.ttf': 'font/ttf' };
  const server = createServer((req, res) => {
    const path = join(SITE, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const file = path.startsWith(SITE) && existsSync(path) && statSync(path).isFile() ? path : join(SITE, 'index.html');
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

async function launch() {
  try {
    return await chromium.launch(browserPath ? { executablePath: browserPath } : {});
  } catch (e) {
    if (browserPath) throw e;
    try {
      return await chromium.launch({ channel: 'chrome' });
    } catch {
      throw new Error('No browser found. Pass --browser with the path to Chromium or Chrome, or install Chrome.');
    }
  }
}

/** Text whose box reaches past its parent or the screen edge. */
function overflowing() {
  return [...document.querySelectorAll('div')]
    .filter((e) => e.children.length === 0 && e.textContent && e.clientWidth)
    .filter((e) => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth + 1)
    .map((e) => e.textContent);
}

async function play(browser, base, run) {
  const context = await browser.newContext({ locale: run.locale, viewport: { width: run.width, height: run.height }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(`script error: ${e.message}`));
  // The browser would otherwise start dragging the image instead of the card.
  await page.addInitScript(() => addEventListener('dragstart', (e) => e.preventDefault(), true));
  const label = LABELS[run.locale];
  const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' });
  const shot = async (screen) => {
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(SHOTS, `${run.name}-${screen}.png`) });
    for (const text of await page.evaluate(overflowing)) problems.push(`${screen}: text runs past the edge: ${text}`);
  };

  await page.goto(`${base}/?access=none`);
  await shot('intro');
  await page.goto(`${base}/?access=limited`);
  await shot('limited');
  // Only 8 photos shared: swipe them all and the card should say so and offer to add more
  await button(label.start).click();
  await page.waitForTimeout(600);
  for (let i = 0; (await button(label.keep).count()) > 0 && i < 12; i++) {
    await button(label.keep).click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(330);
  }
  await page.waitForTimeout(900);
  await shot('limited-done');
  if ((await button(label.addPhotos).count()) === 0) problems.push('limited-done: no Add more photos button');
  // Add the 12 older photos: they must come up even though they are older than the 8 already swiped
  await button(label.addPhotos).click();
  await page.waitForTimeout(1500);
  await shot('limited-added');
  if ((await button(label.nextRound).count()) === 0) problems.push('limited-added: the older photos did not come up');
  else {
    await button(label.nextRound).click();
    await page.waitForTimeout(600);
    let n = 0;
    for (; (await button(label.keep).count()) > 0 && n < 20; n++) {
      await button(label.keep).click({ timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(330);
    }
    if (n !== 12) problems.push(`limited-added: expected 12 older photos, swiped ${n}`);
  }
  await page.goto(base);
  await shot('home');
  // Groups come with the unlock: a free user gets the unlock screen
  await button(label.screenshots).click();
  await page.waitForTimeout(400);
  if ((await button(label.buy).count()) === 0) problems.push('home: a locked group did not open the unlock screen');
  await button(/^(Close|關閉)$/).click();
  await page.waitForTimeout(400);
  await button(label.privacy).click();
  await page.waitForTimeout(400);
  await shot('privacy');
  await button(/^(Close|關閉)$/).click();
  await page.waitForTimeout(400);

  await button(label.start).click();
  await page.waitForTimeout(600);
  await button(label.del).click();
  await page.waitForTimeout(400);
  await button(label.keep).click();
  await page.waitForTimeout(400);
  const { width: w, height: h } = run;
  await page.mouse.move(w / 2, h / 2);
  await page.mouse.down();
  await page.mouse.move(w / 2 - 60, h / 2, { steps: 5 });
  await page.mouse.move(w / 2 - 145, h / 2 + 5, { steps: 8 });
  await shot('swipe');
  await page.mouse.up();
  await page.waitForTimeout(500);

  // Keep one in three so the To delete screen has a mix, until the round ends.
  for (let i = 3; (await button(label.keep).count()) > 0 && i < 40; i++) {
    await button(i % 3 ? label.del : label.keep).click();
    await page.waitForTimeout(330);
  }
  await shot('pending');
  await button(label.confirm).click();
  await page.waitForTimeout(900);
  await shot('done');

  // The last free round of the first day: the summary leads to the unlock screen
  await page.goto(`${base}/?used=2`);
  await page.waitForTimeout(800);
  await button(label.start).click();
  await page.waitForTimeout(600);
  // Keep them all, so the round ends straight on the summary; the last button leaves the page as it is pressed
  for (let i = 0; (await button(label.keep).count()) > 0 && i < 40; i++) {
    await button(label.keep).click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(330);
  }
  await page.waitForTimeout(900);
  await shot('done-out');
  await button(label.out).click();
  await page.waitForTimeout(500);
  await shot('unlock');
  // The preview has no store, so buying unlocks right away
  await button(label.buy).click();
  await page.waitForTimeout(500);
  await shot('unlocked');
  await button(label.keepSwiping).click();
  await page.waitForTimeout(600);
  if ((await button(label.keep).count()) === 0) problems.push('unlocked: Keep swiping did not start a round');

  // Unlocked: the screenshots group shows only screenshots (every 9th fake photo), oldest first
  await button(label.home).click();
  await page.waitForTimeout(800);
  await shot('home-unlocked');
  await button(label.screenshots).click();
  await page.waitForTimeout(1200);
  await shot('group');
  const card = await page.evaluate(() => document.body.innerText);
  if ((await button(label.keep).count()) === 0) problems.push(`group: no photos to swipe (${card.slice(0, 80)})`);
  await button(label.home).click();
  await page.waitForTimeout(800);

  // Coming back on a day with no free rounds left
  await page.goto(`${base}/?used=3`);
  await shot('home-out');
  await button(label.start).click();
  await page.waitForTimeout(500);
  if ((await button(label.buy).count()) === 0) problems.push('home-out: Start did not open the unlock screen');
  await context.close();
  return problems;
}

/** Four phone screens side by side, drawn by the browser so no image library is needed. */
async function compose(browser, run, file) {
  const page = await browser.newPage({ viewport: { width: 1716, height: 912 } });
  const imgs = README_SCREENS.map((s) => `<img src="data:image/png;base64,${readFileSync(join(SHOTS, `${run}-${s}.png`)).toString('base64')}">`).join('');
  await page.setContent(
    `<style>body{margin:0;background:#F1DEC2;display:flex;gap:28px;padding:30px}` +
      `img{width:393px;height:852px;border-radius:38px;outline:4px solid #2B2118;outline-offset:2px}</style>${imgs}`,
  );
  await page.waitForLoadState('load');
  await page.screenshot({ path: join(ROOT, 'docs', file) });
  await page.close();
}

build();
const server = await serve();
const browser = await launch();
let failed = false;
try {
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const run of RUNS) {
    const problems = await play(browser, base, run);
    console.log(problems.length ? `${run.name}: ${problems.length} problem(s)` : `${run.name}: ok`);
    for (const p of problems) console.log(`  ${p}`);
    failed ||= problems.length > 0;
  }
  if (readme && !failed) {
    await compose(browser, 'en-393', 'screens.png');
    await compose(browser, 'zh-393', 'screens.zh-TW.png');
    console.log('Updated docs/screens.png and docs/screens.zh-TW.png');
  }
  console.log(`Screenshots: ${SHOTS}`);
} finally {
  await browser.close();
  server.close();
}
process.exit(failed ? 1 : 0);
