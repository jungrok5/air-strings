// part of the Air Strings smoke tests — run them with tests/run.sh (see tests/README.md)
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
const FACE_DIR = process.env.FACE_DIR || path.join(__dirname, '.cache');
const SHOTS = process.env.SHOTS || path.join(__dirname, '.out');
require('fs').mkdirSync(SHOTS, { recursive: true });
const { chromium, devices } = require('playwright');
const CAM = path.join(FACE_DIR, 'cam.y4m');
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + CAM, '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ locale: 'ko-KR',  ...devices['iPhone 13 landscape'], deviceScaleFactor: 1, permissions: ['camera'] });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(BASE + '/index.html'); await p.waitForTimeout(800);
  await p.click('#startCam');
  await p.waitForFunction(() => document.querySelector('#sheet').hidden, null, { timeout: 90000 });
  await p.evaluate(() => { __airStrings.S.fakeMode = true; __airStrings.S.hands = []; document.querySelector('#clear').click(); __airStrings.setFace('mask'); });
  await p.waitForFunction(() => __airStrings.F.faces.length > 0, null, { timeout: 30000 });
  await p.waitForTimeout(500);
  const face = await p.evaluate(() => { const f = __airStrings.F.faces[0]; return { x: f.x, y: f.y, w: f.w, h: f.h }; });
  console.log('face', JSON.stringify(face));
  const clip = { x: Math.max(0, face.x - face.w*1.6), y: 0, width: face.w*3.2, height: Math.min(390, face.y + face.h*1.6) };
  // every mask, via the menu row (tap = next)
  for (let k = 0; k < 7; k++) {
    await p.screenshot({ path: SHOTS + `/m${k}.png`, clip });
    await p.click('#camBtn'); await p.click('#faceList button[data-m="mask"]');
    if (k === 0) { await p.waitForTimeout(110); await p.screenshot({ path: SHOTS + '/m-mid.png', clip }); }
    await p.waitForTimeout(700);
  }
  console.log('after 7 taps mask =', await p.evaluate(() => __airStrings.F.mask));
  // a synthetic hand swept across the face
  await p.addScriptTag({ content: `
    window.mk = (cx, cy, s) => [[0,1],[-.35,.75],[-.6,.5],[-.75,.25],[-.85,.05],[-.3,0],[-.33,-.4],[-.35,-.65],[-.36,-.9],[-.05,0],[-.05,-.45],[-.05,-.75],[-.05,-1],[.18,0],[.19,-.4],[.2,-.65],[.21,-.9],[.4,.05],[.42,-.25],[.44,-.5],[.45,-.7]].map(([x,y]) => ({x: cx + x*s, y: cy + y*s}));
    window.toNorm = pts => { const v=document.querySelector('#cam'), W=innerWidth, H=innerHeight, vw=v.videoWidth, vh=v.videoHeight, sc=Math.max(W/vw,H/vh), dw=vw*sc, dh=vh*sc, ox=(W-dw)/2, oy=(H-dh)/2, m=__airStrings.S.mirror;
      return pts.map(p => { let x=(p.x-ox)/dw; if (m) x=1-x; return {x, y:(p.y-oy)/dh, z:0}; }); };`});
  const m0 = await p.evaluate(() => __airStrings.F.mask);
  for (let k = 0; k <= 8; k++) {
    const x = face.x - face.w*1.4 + k*face.w*0.35;
    await p.evaluate(([x, y, s]) => __airStrings.feed([toNorm(mk(x, y, s))]), [x, face.y + face.h*.6, face.h*.9]);
    await p.waitForTimeout(33);
    if (k === 5) await p.screenshot({ path: SHOTS + '/m-hand.png', clip });
  }
  const m1 = await p.evaluate(() => __airStrings.F.mask);
  // a slow hand must not change it
  await p.waitForTimeout(800);
  for (let k = 0; k <= 30; k++) { await p.evaluate(([x, y, s]) => __airStrings.feed([toNorm(mk(x, y, s))]), [face.x - face.w + k*face.w*.07, face.y + face.h*.6, face.h*.9]); await p.waitForTimeout(33); }
  const m2 = await p.evaluate(() => __airStrings.F.mask);
  await p.evaluate(() => __airStrings.feed([]));
  // a fast finger swipe on the screen across the face
  await p.waitForTimeout(800);
  const fy = Math.max(20, face.y + face.h*.5); await p.mouse.move(face.x - face.w*1.2, fy); await p.mouse.down(); await p.mouse.move(face.x + face.w*1.2, fy, { steps: 4 }); await p.mouse.up();
  const m3 = await p.evaluate(() => __airStrings.F.mask);
  console.log('hand swipe', m0, '->', m1, '| slow hand', m2, '| finger swipe', m3);
  await p.reload(); await p.waitForTimeout(500); await p.click('#startCam');
  await p.waitForFunction(() => document.querySelector('#sheet').hidden, null, { timeout: 90000 });
  console.log('pref', await p.evaluate(() => [__airStrings.F.mode, __airStrings.F.mask]));
  console.log('errors', errs);
  await b.close();
})().catch(e => { console.error('ERR', e); process.exit(1); });
