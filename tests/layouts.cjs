// part of the Air Strings smoke tests — run them with tests/run.sh (see tests/README.md)
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
const FACE_DIR = process.env.FACE_DIR || path.join(__dirname, '.cache');
const SHOTS = process.env.SHOTS || path.join(__dirname, '.out');
require('fs').mkdirSync(SHOTS, { recursive: true });
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  for (const [name, opt] of [['narrow', {...devices['iPhone SE'], deviceScaleFactor:1}], ['land', {...devices['iPhone 13 landscape'], deviceScaleFactor:1}], ['desk', {viewport:{width:1280,height:800}}]]) {
    const p = await (await b.newContext({ locale: 'ko-KR', ...opt, permissions:['camera']})).newPage();
    const errs=[]; p.on('pageerror', e => errs.push(e.message));
    await p.goto(BASE + '/index.html'); await p.waitForTimeout(800);
    if (name==='desk') await p.screenshot({ path: SHOTS + `/s-${name}-sheet.png` });
    await p.click('#startTouch'); await p.waitForTimeout(600);
    await p.mouse.move(opt.viewport.width*.45, 40); await p.mouse.down(); for (let y=40; y<opt.viewport.height-80; y+=25) await p.mouse.move(opt.viewport.width*.45, y); await p.mouse.up();
    await p.waitForTimeout(120);
    const sw = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await p.screenshot({ path: SHOTS + `/s-${name}.png` });
    console.log(name, 'overflow', sw, 'errors', errs);
  }
  await b.close();
})();
