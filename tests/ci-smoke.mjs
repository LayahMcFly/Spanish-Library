/* Minimal browser smoke test for CI: serves www/ and checks that the screens the app is built
   around actually render. Nothing leaves the runner — no catalogue, no translator — so it is
   safe to run on every push. Run with: node tests/ci-smoke.mjs */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize, sep } from 'node:path';

const ROOT = normalize(join(process.cwd(), 'www'));
const PORT = 8765;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary'
};

const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = normalize(join(ROOT, path === '/' ? 'index.html' : path));
    if (!file.startsWith(ROOT + sep)) { res.writeHead(403); res.end(); return; }
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch (e) {
    res.writeHead(404); res.end('not found');
  }
});

const fails = [];
function ok(name, pass, extra = '') {
  console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`);
  if (!pass) fails.push(name);
}

await new Promise(r => server.listen(PORT, r));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => {
  const t = m.text();
  if (m.type() === 'error' && !/Failed to load resource|favicon/i.test(t)) errors.push(t);
});

const url = hash => `http://localhost:${PORT}/index.html#/${hash}`;

try {
  await page.goto(url('library'), { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  ok('the library draws a shelf', await page.locator('.bcard').count() > 0);

  const shown = (await page.locator('#verTxt').textContent()).trim();
  const built = JSON.parse(await readFile(join(ROOT, 'version.json'), 'utf8')).version;
  ok('the footer shows the built version', shown === 'v' + built, shown);

  await page.goto(url('settings'), { waitUntil: 'load' });
  await page.waitForTimeout(900);
  ok('settings has its seven sections', await page.locator('.settings .card').count() === 7);
  ok('settings has a shortcut per section', await page.locator('.jump .chip').count() === 7);
  ok('the Language section offers both languages', await page.locator('#set-language .seg button').count() === 2);

  /* the regression that reached a phone: an empty search opened a sheet with nothing in it */
  await page.goto(url('library'), { waitUntil: 'load' });
  await page.waitForTimeout(900);
  await page.evaluate(() => Online.open('', ''));
  await page.waitForTimeout(500);
  ok('the online sheet opens with a form', await page.locator('#aoForm').count() === 1);
  ok('it has a book-name box', await page.locator('#aoTitle').count() === 1);
  ok('it has a creator box', await page.locator('#aoAuthor').count() === 1);
  ok('it shows the idea chips', await page.locator('[data-act="aoTry"]').count() === 5);

  ok('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
} catch (e) {
  fails.push('exception: ' + e.message);
  console.error(e);
} finally {
  await browser.close();
  server.close();
}

console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nall checks passed');
process.exit(fails.length ? 1 : 0);
