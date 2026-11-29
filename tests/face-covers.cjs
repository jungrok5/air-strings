// part of the Air Strings smoke tests — run them with tests/run.sh (see tests/README.md)
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
const FACE_DIR = process.env.FACE_DIR || path.join(__dirname, '.cache');
const SHOTS = process.env.SHOTS || path.join(__dirname, '.out');
require('fs').mkdirSync(SHOTS, { recursive: true });
const { chromium, devices } = require('playwright');
const fs = require('fs');
const CAM = path.join(FACE_DIR, 'cam.y4m');
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + CAM, '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ locale: 'ko-KR',  ...devices['iPhone 13'], deviceScaleFactor: 1, permissions: ['camera'] });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(BASE + '/index.html'); await p.waitForTimeout(800);
  await p.click('#startCam');
  await p.waitForFunction(() => document.querySelector('#sheet').hidden, null, { timeout: 90000 });
  await p.waitForTimeout(800);
  await p.screenshot({ path: SHOTS + '/f0-none.png' });
  await p.click('#camBtn'); await p.waitForTimeout(150); await p.screenshot({ path: SHOTS + '/f1-menu.png' });
  for (const m of ['fox', 'robot', 'moon', 'pixel', 'blur', 'hide']) {
    await p.evaluate(m => __airStrings.setFace(m), m);
    await p.waitForTimeout(m === 'fox' ? 6000 : 900);
    const st = await p.evaluate(() => ({ det: !!__airStrings.F.det, faces: __airStrings.F.faces.map(f => [Math.round(f.x), Math.round(f.y), Math.round(f.w), +f.roll.toFixed(2)]), camOn: document.querySelector('#cam').classList.contains('on') }));
    console.log(m, JSON.stringify(st));
    await p.evaluate(() => { document.querySelector('#camMenu').hidden = true; }); await p.screenshot({ path: SHOTS + `/f-${m}.png`, clip: {x:0,y:0,width:390,height:330} });
  }
  // recording with the fox mask: the mask must be in the recorded frame
  await p.evaluate(() => __airStrings.setFace('fox')); await p.waitForTimeout(600);
  await p.evaluate(() => { __airStrings.RP.count = false; __airStrings.RP.short = false; }); await p.click('#rec'); await p.click('#recGo'); await p.waitForTimeout(1500);
  const shot = await p.evaluate(() => __airStrings.composeCanvas().toDataURL('image/jpeg', .85));
  fs.writeFileSync(SHOTS + '/f-recframe.jpg', Buffer.from(shot.split(',')[1], 'base64'));
  await p.click('#rec'); await p.waitForTimeout(600);
  console.log('rec', await p.evaluate(() => ({ size: __airStrings.R.blob?.size })));
  await p.reload(); await p.waitForTimeout(500); await p.click('#startCam');
  await p.waitForFunction(() => document.querySelector('#sheet').hidden, null, { timeout: 90000 });
  console.log('pref after reload', await p.evaluate(() => __airStrings.F.mode));
  console.log('errors', errs);
  await b.close();
})().catch(e => { console.error('ERR', e); process.exit(1); });
