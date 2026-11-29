// part of the Air Strings smoke tests — run them with tests/run.sh (see tests/README.md)
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
const FACE_DIR = process.env.FACE_DIR || path.join(__dirname, '.cache');
const SHOTS = process.env.SHOTS || path.join(__dirname, '.out');
require('fs').mkdirSync(SHOTS, { recursive: true });
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ locale: 'ko-KR',  ...devices['iPhone 13'], deviceScaleFactor: 1 })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '/index.html'); await p.waitForTimeout(400); await p.click('#startTouch'); await p.waitForTimeout(400);
  await p.evaluate(() => { window.__fl = 0; const A = __airStrings; setInterval(() => { if (A.S.flash) window.__fl++; }, 10); });
  await p.mouse.move(200, 100); await p.mouse.down(); await p.mouse.move(200, 560, { steps: 3 }); await p.mouse.up(); await p.waitForTimeout(80);
  await p.screenshot({ path: SHOTS + '/flash.png' });
  const fast = await p.evaluate(() => window.__fl);
  await p.waitForTimeout(600); await p.evaluate(() => { window.__fl = 0; });
  await p.mouse.move(120, 100); await p.mouse.down(); for (let y = 100; y <= 560; y += 4) { await p.mouse.move(120, y); await p.waitForTimeout(16); } await p.mouse.up();
  const slow = await p.evaluate(() => window.__fl);
  console.log('fast strum flash ticks', fast, fast > 0 ? '✓' : '✗', '| slow strum flash ticks', slow, slow === 0 ? '✓' : '✗');
  console.log('errors', errs);
  await b.close();
})();
