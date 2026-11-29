// part of the Air Strings smoke tests — run them with tests/run.sh (see tests/README.md)
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
const FACE_DIR = process.env.FACE_DIR || path.join(__dirname, '.cache');
const SHOTS = process.env.SHOTS || path.join(__dirname, '.out');
require('fs').mkdirSync(SHOTS, { recursive: true });
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ locale: 'ko-KR',  ...devices['iPhone 13'], deviceScaleFactor: 1, permissions: ['camera'] }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(BASE + '/index.html'); await p.waitForTimeout(400);
  await p.click('#startCam'); await p.waitForFunction(() => document.querySelector('#sheet').hidden, null, { timeout: 90000 });
  await p.evaluate(() => { __airStrings.S.fakeMode = true; __airStrings.S.hands = []; });
  console.log('numHands 4:', await p.evaluate(() => document.documentElement.innerHTML.includes('numHands:4')));
  // 1) pads on from the menu
  await p.click('#layoutBtn'); await p.waitForTimeout(100); await p.screenshot({ path: SHOTS + '/p-menu.png' });
  await p.click('#padToggle'); await p.waitForTimeout(400);
  const pads = await p.evaluate(() => __airStrings.S.pads.map(q => ({ id: q.id, s: q.s, x: Math.round((q.x + q.w/2)*innerWidth), y: Math.round((q.y + q.h/2)*innerHeight) })));
  console.log('1) pads', pads.length, pads.map(q => q.s).join(','));
  await p.screenshot({ path: SHOTS + '/p-pads.png' });
  // 2) tap every pad
  const before = await p.evaluate(() => __airStrings.voices());
  for (const q of pads){ await p.mouse.click(q.x, q.y); await p.waitForTimeout(110); }
  console.log('2) hit all', await p.evaluate(() => __airStrings.S.pads.filter(q => q.hitAt > 0).length), '/', pads.length);
  await p.mouse.click(pads[0].x, pads[0].y); await p.waitForTimeout(30); await p.screenshot({ path: SHOTS + '/p-hit.png' });
  // 3) a finger on a pad plus a finger sweeping does not make a string; the sweep still plucks
  const n0 = await p.evaluate(() => __airStrings.S.strings.length);
  await p.evaluate(([px, py]) => { const c = document.querySelector('#fx'), ev = (t, id, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, clientX: x, clientY: y, bubbles: true, pointerType: 'touch' }));
    ev('pointerdown', 51, px, py); ev('pointerdown', 52, 200, 150); for (let y = 150; y < 520; y += 30) ev('pointermove', 52, 200, y); ev('pointerup', 52, 200, 520); ev('pointerup', 51, px, py); }, [pads[3].x, pads[3].y]);
  await p.waitForTimeout(150);
  console.log('3) strings', n0, '->', await p.evaluate(() => __airStrings.S.strings.length), 'plucked:', await p.evaluate(() => __airStrings.S.strings.some(s => s.vib.length)));
  // 4) hands: a fast fingertip into a pad hits it, a slow one does not
  await p.addScriptTag({ content: `
    window.mk = (cx, cy, s) => [[0,1],[-.35,.75],[-.6,.5],[-.75,.25],[-.85,.05],[-.3,0],[-.33,-.4],[-.35,-.65],[-.36,-.9],[-.05,0],[-.05,-.45],[-.05,-.75],[-.05,-1],[.18,0],[.19,-.4],[.2,-.65],[.21,-.9],[.4,.05],[.42,-.25],[.44,-.5],[.45,-.7]].map(([x,y]) => ({x: cx + x*s, y: cy + s + (y-1)*s}));
    window.toNorm = pts => { const v=document.querySelector('#cam'), W=innerWidth, H=innerHeight, vw=v.videoWidth||1280, vh=v.videoHeight||720, sc=Math.max(W/vw,H/vh), dw=vw*sc, dh=vh*sc, ox=(W-dw)/2, oy=(H-dh)/2, m=__airStrings.S.mirror;
      return pts.map(q => { let x=(q.x-ox)/dw; if (m) x=1-x; return {x, y:(q.y-oy)/dh, z:0}; }); };
    window.tipAt = (x, y, s = 60) => mk(x + .36*s, y + .9*s, s);`});
  const feed = async (x, y) => { await p.evaluate(([x, y]) => __airStrings.feed([toNorm(tipAt(x, y))]), [x, y]); await p.waitForTimeout(34); };
  const tgt = pads[5]; await p.evaluate(() => __airStrings.S.pads.forEach(q => q.hitAt = 0));
  for (let k = 0; k <= 6; k++) await feed(tgt.x + 120 - k*20, tgt.y - 60 + k*10);
  const fast = await p.evaluate(id => __airStrings.S.pads.find(q => q.id === id).hitAt > 0, tgt.id);
  await feed(tgt.x + 200, tgt.y - 100); await p.waitForTimeout(400); await p.evaluate(() => __airStrings.S.pads.forEach(q => q.hitAt = 0));
  for (let k = 0; k <= 40; k++) await feed(tgt.x + 120 - k*3, tgt.y - 60 + k*1.5);
  const slow = await p.evaluate(id => __airStrings.S.pads.find(q => q.id === id).hitAt > 0, tgt.id);
  console.log('4) hand into pad: fast hits', fast, '| slow hits', slow);
  await p.evaluate(() => __airStrings.feed([]));
  // 5) edit: move, resize, choose a sound, delete via the bin
  await p.click('#editBtn'); await p.waitForTimeout(200);
  await p.screenshot({ path: SHOTS + '/p-edit.png' });
  const q1 = await p.evaluate(() => { const q = __airStrings.S.pads[3]; return { id: q.id, x: q.x, y: q.y, w: q.w, h: q.h }; });
  const cx = (q1.x + q1.w/2)*390, cy = (q1.y + q1.h/2)*664;
  await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx + 60, cy + 40, { steps: 5 }); await p.mouse.up();
  const brx = (q1.x + q1.w)*390 + 60, bry = (q1.y + q1.h)*664 + 40;
  await p.mouse.move(brx, bry); await p.mouse.down(); await p.mouse.move(brx + 40, bry + 30, { steps: 5 }); await p.mouse.up();
  const q2 = await p.evaluate(id => { const q = __airStrings.S.pads.find(x => x.id === id); return { x: q.x, y: q.y, w: q.w, h: q.h }; }, q1.id);
  console.log('5) move', [q1.x, q1.y].map(v => v.toFixed(3)), '->', [q2.x, q2.y].map(v => v.toFixed(3)), '| size', [q1.w, q1.h].map(v => v.toFixed(3)), '->', [q2.w, q2.h].map(v => v.toFixed(3)));
  await p.mouse.click((q2.x + q2.w/2)*390, (q2.y + q2.h/2)*664); await p.waitForTimeout(150);
  await p.screenshot({ path: SHOTS + '/p-padmenu.png' });
  await p.click('#padSounds button[data-s="cG"]'); await p.waitForTimeout(150);
  console.log('   sound', await p.evaluate(id => __airStrings.S.pads.find(x => x.id === id).s, q1.id));
  const bin = await p.evaluate(() => __airStrings.binPos()); const c2 = { x: (q2.x + q2.w/2)*390, y: (q2.y + q2.h/2)*664 };
  await p.mouse.move(c2.x, c2.y); await p.mouse.down(); for (let k = 1; k <= 10; k++) await p.mouse.move(c2.x + (bin.x - c2.x)*k/10, c2.y + (bin.y - c2.y)*k/10);
  await p.screenshot({ path: SHOTS + '/p-bin.png' }); await p.mouse.up(); await p.waitForTimeout(100);
  console.log('   bin: pads', pads.length, '->', await p.evaluate(() => __airStrings.S.pads.length));
  await p.click('#padAdd'); await p.click('#padDone'); await p.waitForTimeout(100);
  console.log('   add + done:', await p.evaluate(() => ({ pads: __airStrings.S.pads.length, edit: __airStrings.S.padEdit, acts: !document.querySelector('.acts').hidden })));
  // 6) loop records pad hits
  const pp = await p.evaluate(() => __airStrings.S.pads.map(q => ({ id: q.id, x: (q.x + q.w/2)*innerWidth, y: (q.y + q.h/2)*innerHeight })));
  await p.click('#loop'); await p.mouse.click(pp[0].x, pp[0].y); await p.waitForTimeout(250); await p.mouse.click(pp[1].x, pp[1].y); await p.waitForTimeout(250); await p.click('#loop');
  await p.evaluate(() => __airStrings.S.pads.forEach(q => q.hitAt = 0)); await p.waitForTimeout(1200);
  console.log('6) loop replays pads:', await p.evaluate(() => __airStrings.S.pads.filter(q => q.hitAt > 0).length));
  await p.click('#loop');
  // 7) saved and shared
  await p.waitForTimeout(800);
  const code = await p.evaluate(() => __airStrings.shareCode());
  await p.reload(); await p.waitForTimeout(500); await p.click('#startTouch'); await p.waitForTimeout(400);
  console.log('7) reload:', await p.evaluate(() => ({ on: __airStrings.S.padsOn, pads: __airStrings.S.pads.length, sounds: __airStrings.S.pads.map(q => q.s).join(',') })));
  const p2 = await (await b.newContext({ locale: 'ko-KR',  ...devices['iPhone 13 landscape'], deviceScaleFactor: 1 })).newPage(); p2.on('pageerror', e => errs.push('P2 ' + e.message));
  await p2.goto(BASE + '/index.html#s=' + code); await p2.waitForTimeout(400); await p2.click('#startTouch'); await p2.waitForTimeout(400);
  console.log('   link:', await p2.evaluate(() => ({ on: __airStrings.S.padsOn, pads: __airStrings.S.pads.length, strings: __airStrings.S.strings.length })));
  await p2.screenshot({ path: SHOTS + '/p-land.png' });
  console.log('errors', errs);
  await b.close();
})().catch(e => { console.error('ERR', e); process.exit(1); });
