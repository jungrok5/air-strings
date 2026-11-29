// part of the Air Strings smoke tests — run them with tests/run.sh (see tests/README.md)
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
const FACE_DIR = process.env.FACE_DIR || path.join(__dirname, '.cache');
const SHOTS = process.env.SHOTS || path.join(__dirname, '.out');
require('fs').mkdirSync(SHOTS, { recursive: true });
const { chromium, devices } = require('playwright');
const OUT = SHOTS;
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ locale: 'ko-KR',  ...devices['iPhone 13'], deviceScaleFactor: 1, permissions: ['camera'] });
  const p = await ctx.newPage();
  const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(BASE + '/index.html');
  await p.waitForTimeout(1500);
  await p.screenshot({ path: OUT + '/1-sheet.png' });
  await p.click('#startCam');
  await p.waitForFunction(() => document.querySelector('#sheet').hidden, null, { timeout: 90000 });
  await p.waitForTimeout(1200);
  const st = await p.evaluate(() => ({ mode: __airStrings.S.mode, strings: __airStrings.S.strings.length }));
  console.log('started', st);
  await p.screenshot({ path: OUT + '/2-stage.png' });

  // synthetic hands, built in screen px then converted to the video's normalised space
  await p.addScriptTag({ content: `
    window.mk = (cx, cy, s, pose, rot=0) => {
      let P = [[0,1],[-.35,.75],[-.6,.5],[-.75,.25],[-.85,.05],[-.3,0],[-.33,-.4],[-.35,-.65],[-.36,-.9],[-.05,0],[-.05,-.45],[-.05,-.75],[-.05,-1],[.18,0],[.19,-.4],[.2,-.65],[.21,-.9],[.4,.05],[.42,-.25],[.44,-.5],[.45,-.7]];
      if (pose==='pinch'){ P[4]=[-.45,-.35]; P[8]=[-.45,-.35]; P[7]=[-.42,-.5]; P[6]=[-.36,-.35]; P[3]=[-.6,-.1]; }
      if (pose==='fist' || pose==='point'){ for (const [t,x] of [[12,-.05],[16,.2],[20,.42]]) P[t]=[x,.3]; for (const [t,x] of [[11,-.05],[15,.2],[19,.43]]) P[t]=[x,.15]; P[4]=[-.1,.25]; }
      if (pose==='fist'){ P[8]=[-.3,.3]; P[7]=[-.32,.15]; }
      const c=Math.cos(rot), sn=Math.sin(rot);
      return P.map(([x,y]) => ({x: cx + (x*c - (y-1)*sn)*s, y: cy + s + (x*sn + (y-1)*c)*s}));
    };
    window.toNorm = pts => { const v=document.querySelector('#cam'), W=innerWidth, H=innerHeight, vw=v.videoWidth||1280, vh=v.videoHeight||720, sc=Math.max(W/vw,H/vh), dw=vw*sc, dh=vh*sc, ox=(W-dw)/2, oy=(H-dh)/2, m=__airStrings.S.mirror;
      return pts.map(p => { let x=(p.x-ox)/dw; if (m) x=1-x; return {x, y:(p.y-oy)/dh, z:0}; }); };
    window.feedPx = hands => __airStrings.feed(hands.map(toNorm));
  `});
  const W = 390, H = 664;
  const feed = async (hands) => { await p.evaluate(h => feedPx(h.map(a => mk(...a))), hands); await p.waitForTimeout(34); };

  // a) clear seeds, then (editing) hold two pinches still, then stretch a string
  await p.evaluate(() => document.querySelector('#clear').click()); await p.waitForTimeout(500);
  await p.evaluate(() => __airStrings.padEditToggle(true));
  for (let k = 0; k < 12; k++) await feed([[165, 300, 70, 'pinch'], [225, 290, 70, 'pinch']]);
  for (let k = 0; k <= 10; k++) await feed([[195 - 30 - k*10, 300, 70, 'pinch'], [195 + 30 + k*10, 290 - k*3, 70, 'pinch']]);
  await p.screenshot({ path: OUT + '/3-live.png' });
  for (let k = 0; k < 8; k++) await feed([[85, 300, 70, 'pinch'], [305, 260, 70, 'open']]);
  const nA = await p.evaluate(() => __airStrings.S.strings.filter(s => !s.dying).length);
  console.log('a) strings after stretch', nA);

  // b) pluck: a pointing hand sweeps down across it
  const v0 = await p.evaluate(() => __airStrings.S.strings[0]?.vib.length);
  for (let k = 0; k < 6; k++) await feed([[200, 120 + k*45, 70, 'point']]);
  const v1 = await p.evaluate(() => ({ vib: __airStrings.S.strings[0]?.vib.length, sparks: __airStrings.S.sparks.length, voices: __airStrings.voices() }));
  console.log('b) pluck', v0, '->', v1);
  await p.screenshot({ path: OUT + '/4-pluck.png' });

  // c) wheel: open palm held still, then turned, then a fist
  for (let k = 0; k < 28; k++) await feed([[200, 380, 70, 'open']]);
  const w0 = await p.evaluate(() => ({ wheel: !!__airStrings.S.wheel, inst: __airStrings.S.inst }));
  for (let k = 1; k <= 10; k++) await feed([[200, 380, 70, 'open', k*0.08]]);
  await p.screenshot({ path: OUT + '/5-wheel.png' });
  const w1 = await p.evaluate(() => ({ wheel: !!__airStrings.S.wheel, inst: __airStrings.S.inst }));
  for (let k = 0; k < 20; k++) await feed([[200, 380, 70, 'fist', .8]]);
  const w2 = await p.evaluate(() => ({ wheel: !!__airStrings.S.wheel, inst: __airStrings.S.inst }));
  console.log('c) wheel', w0, w1, w2);
  for (let k = 0; k < 5; k++) await feed([]);

  // d) a new string with the new instrument; a fist on it no longer deletes it
  for (let k = 0; k < 12; k++) await feed([[150, 520, 60, 'pinch'], [240, 540, 60, 'pinch']]);
  for (let k = 0; k <= 8; k++) await feed([[150 - k*8, 520, 60, 'pinch'], [240 + k*8, 540, 60, 'pinch']]);
  for (let k = 0; k < 8; k++) await feed([[86, 520, 60, 'pinch'], [304, 540, 60, 'open']]);
  const d0 = await p.evaluate(() => __airStrings.S.strings.filter(s => !s.dying).map(s => s.inst));
  for (let k = 0; k < 15; k++) await feed([[195, 470, 60, 'fist']]);
  await p.waitForTimeout(500);
  const d1 = await p.evaluate(() => __airStrings.S.strings.filter(s => !s.dying).map(s => s.inst));
  console.log('d) fist delete', d0, '->', d1);
  for (let k = 0; k < 5; k++) await feed([]);

  // e) loop: record two plucks by touch, then it plays back (playing, not editing)
  await p.evaluate(() => { __airStrings.S.fakeMode = true; __airStrings.padEditToggle(false); });
  await p.click('#loop');
  const swipe = async (x) => { await p.mouse.move(x, 150); await p.mouse.down(); for (let y = 150; y <= 450; y += 30) await p.mouse.move(x, y); await p.mouse.up(); };
  await swipe(150); await p.waitForTimeout(300); await swipe(250); await p.waitForTimeout(300);
  await p.click('#loop');
  const e0 = await p.evaluate(() => ({ state: __airStrings.LP.state, ev: __airStrings.LP.ev.length, len: __airStrings.LP.len }));
  const s0 = await p.evaluate(() => __airStrings.S.strings[0].vib.length);
  await p.waitForTimeout(1500);
  const s1 = await p.evaluate(() => __airStrings.S.strings[0].vib.map(v => Math.round(performance.now() - v.t0)));
  console.log('e) loop', e0, 'vib ages after wait', s1);

  // f) touch (editing): two fingers make a string (synthetic pointer events)
  await p.evaluate(() => __airStrings.padEditToggle(true));
  await p.evaluate(() => {
    const c = document.querySelector('#fx'), ev = (t, id, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, clientX: x, clientY: y, bubbles: true, pointerType: 'touch' }));
    ev('pointerdown', 11, 60, 600); ev('pointerdown', 12, 120, 610); for (let k = 0; k < 10; k++) { ev('pointermove', 12, 120 + k*24, 610 - k*3); }
    ev('pointerup', 12, 336, 580); ev('pointerup', 11, 60, 600);
  });
  await p.waitForTimeout(400);
  console.log('f) touch strings', await p.evaluate(() => __airStrings.S.strings.filter(s => !s.dying).length));
  await p.evaluate(() => __airStrings.padEditToggle(false));
  await p.click('#instBtn'); await p.waitForTimeout(200);
  await p.screenshot({ path: OUT + '/6-menu.png' });
  console.log('errors', errs);
  await b.close();
})().catch(e => { console.error('ERR', e); process.exit(1); });
