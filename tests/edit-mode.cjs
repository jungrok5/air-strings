// part of the Air Strings smoke tests — run them with tests/run.sh (see tests/README.md)
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
const FACE_DIR = process.env.FACE_DIR || path.join(__dirname, '.cache');
const SHOTS = process.env.SHOTS || path.join(__dirname, '.out');
require('fs').mkdirSync(SHOTS, { recursive: true });
const { chromium, devices } = require('playwright');
const DIR = FACE_DIR + '/';
async function open(b, cam, dev = 'iPhone 13'){
  const ctx = await b.newContext({ locale: 'ko-KR',  ...devices[dev], deviceScaleFactor: 1, permissions: ['camera'] }); const p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => p.errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') p.errs.push(m.text()); });
  await p.goto(BASE + '/index.html'); await p.waitForTimeout(400);
  await p.click('#startCam'); await p.waitForFunction(() => document.querySelector('#sheet').hidden, null, { timeout: 90000 });
  await p.addScriptTag({ content: `
    window.mk = (cx, cy, s, pose) => { let P = [[0,1],[-.35,.75],[-.6,.5],[-.75,.25],[-.85,.05],[-.3,0],[-.33,-.4],[-.35,-.65],[-.36,-.9],[-.05,0],[-.05,-.45],[-.05,-.75],[-.05,-1],[.18,0],[.19,-.4],[.2,-.65],[.21,-.9],[.4,.05],[.42,-.25],[.44,-.5],[.45,-.7]];
      if (pose==='pinch'){ P[4]=[-.45,-.35]; P[8]=[-.45,-.35]; P[7]=[-.42,-.5]; P[6]=[-.36,-.35]; P[3]=[-.6,-.1]; }
      if (pose==='fist' || pose==='point'){ for (const [t,x] of [[12,-.05],[16,.2],[20,.42]]) P[t]=[x,.3]; for (const [t,x] of [[11,-.05],[15,.2],[19,.43]]) P[t]=[x,.15]; P[4]=[-.1,.25]; }
      if (pose==='fist'){ P[8]=[-.3,.3]; P[7]=[-.32,.15]; }
      return P.map(([x,y]) => ({x: cx + x*s, y: cy + s + (y-1)*s})); };
    window.toNorm = pts => { const v=document.querySelector('#cam'), W=innerWidth, H=innerHeight, vw=v.videoWidth||1280, vh=v.videoHeight||720, sc=Math.max(W/vw,H/vh), dw=vw*sc, dh=vh*sc, ox=(W-dw)/2, oy=(H-dh)/2, m=__airStrings.S.mirror;
      return pts.map(q => { let x=(q.x-ox)/dw; if (m) x=1-x; return {x, y:(q.y-oy)/dh, z:0}; }); };
    window.pin = (x, y, pose, s = 70) => mk(x + .45*s, y + .35*s, s, pose);`});
  return p;
}
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + DIR + 'cam.y4m', '--autoplay-policy=no-user-gesture-required'] });
  const p = await open(b);
  await p.evaluate(() => { __airStrings.S.fakeMode = true; __airStrings.S.hands = []; });
  const feed = async (hands) => { await p.evaluate(h => __airStrings.feed(h.map(a => toNorm(pin(...a)))), hands); await p.waitForTimeout(34); };
  const n = () => p.evaluate(() => __airStrings.S.strings.filter(s => !s.dying).length);
  const touch2 = () => p.evaluate(() => { const c = document.querySelector('#fx'), ev = (t, id, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, clientX: x, clientY: y, bubbles: true, pointerType: 'touch' }));
    ev('pointerdown', 61, 60, 600); ev('pointerdown', 62, 120, 610); for (let k = 0; k < 10; k++) ev('pointermove', 62, 120 + k*24, 610 - k*3); ev('pointerup', 62, 336, 580); ev('pointerup', 61, 60, 600); });
  // 1) playing: two fingers and two still pinches make nothing; a fist removes nothing
  const n0 = await n(); await touch2(); await p.waitForTimeout(100);
  for (let k = 0; k < 15; k++) await feed([[120, 560, 'pinch'], [280, 560, 'pinch']]);
  for (let k = 0; k < 6; k++) await feed([[60, 560, 'pinch'], [330, 560, 'open']]);
  const s0 = await p.evaluate(() => { const s = __airStrings.S.strings[0]; return { x: (s.a.x + s.b.x)/2*innerWidth, y: (s.a.y + s.b.y)/2*innerHeight }; });
  for (let k = 0; k < 15; k++) await feed([[s0.x, s0.y, 'fist']]);
  await feed([]); await p.waitForTimeout(400);
  console.log('1) playing: strings', n0, '->', await n(), '(must stay)');
  // 2) editing by touch: two fingers make a string
  await p.click('#editBtn'); await p.waitForTimeout(100);
  await touch2(); await p.waitForTimeout(150);
  const n1 = await n(); console.log('2) edit touch string:', n1 === n0 + 1, '| bar:', await p.evaluate(() => ({ editBar: !document.querySelector('#editBar').hidden, acts: !document.querySelector('.acts').hidden })));
  // 3) editing by hand: a pinch that moves at once (playing) makes nothing; held still 0.3 s then pulled apart makes a string
  await feed([]); await feed([]);
  for (let k = 0; k <= 12; k++) await feed([[180 - k*10, 300, 'pinch'], [220 + k*10, 300, 'pinch']]);
  for (let k = 0; k < 6; k++) await feed([[60, 300, 'pinch'], [340, 300, 'open']]);
  const n2 = await n(); await feed([]); await feed([]);
  for (let k = 0; k < 12; k++) await feed([[170, 220, 'pinch'], [230, 220, 'pinch']]);
  await p.screenshot({ path: SHOTS + '/e-arm.png' });
  for (let k = 0; k <= 10; k++) await feed([[170 - k*11, 220, 'pinch'], [230 + k*11, 220 - k*3, 'pinch']]);
  for (let k = 0; k < 6; k++) await feed([[60, 220, 'pinch'], [340, 190, 'open']]);
  const n3 = await n(); console.log('3) moving pinch:', n2 === n1 ? 'no string ✓' : 'STRING ✗', '| held pinch:', n3 === n2 + 1 ? 'string ✓' : 'none ✗');
  // 4) grab needs a still hold of 0.2 s
  await feed([]); await feed([]);
  const e = await p.evaluate(() => { const s = __airStrings.S.strings.filter(x => !x.dying).slice(-1)[0]; return { id: s.id, x: s.b.x*innerWidth, y: s.b.y*innerHeight }; });
  for (let k = 0; k < 3; k++) await feed([[e.x, e.y + 60, 'open']]);
  await feed([[e.x, e.y, 'pinch']]); for (let k = 1; k < 4; k++) await feed([[e.x - k*25, e.y + k*25, 'pinch']]);   // moves at once: no grab
  const g1 = await p.evaluate(() => !!__airStrings.S.grab);
  for (let k = 0; k < 4; k++) await feed([[e.x, e.y + 60, 'open']]);
  for (let k = 0; k < 9; k++) await feed([[e.x, e.y, 'pinch']]);
  const g2 = await p.evaluate(() => __airStrings.S.grab && __airStrings.S.grab.part);
  console.log('4) grab: quick move', g1 ? 'grabbed ✗' : 'none ✓', '| still hold', g2 ? 'grabbed ✓' : 'none ✗');
  for (let k = 0; k < 4; k++) await feed([[e.x, e.y + 60, 'open']]);
  // 5) wheel opens only while editing
  await feed([]);
  for (let k = 0; k < 28; k++) await feed([[200, 380, 'open']]);
  const w1 = await p.evaluate(() => !!__airStrings.S.wheel); for (let k = 0; k < 15; k++) await feed([[200, 380, 'fist']]); await feed([]);
  await p.click('#padDone'); await p.waitForTimeout(100);
  for (let k = 0; k < 28; k++) await feed([[200, 380, 'open']]);
  const w2 = await p.evaluate(() => !!__airStrings.S.wheel); await feed([]);
  console.log('5) wheel: editing', w1, '| playing', w2);
  // 6) face swipe: an open palm changes the mask, a pointing hand does not
  await p.evaluate(() => __airStrings.setFace('mask'));
  await p.waitForFunction(() => __airStrings.F.det && __airStrings.F.faces.length, null, { timeout: 30000 }); await p.waitForTimeout(400);
  const f = await p.evaluate(() => { const f = __airStrings.F.faces[0]; return { x: f.x, y: Math.max(40, f.y), w: f.w, h: f.h }; });
  const m0 = await p.evaluate(() => __airStrings.F.mask);
  for (let k = 0; k <= 8; k++) await p.evaluate(([x, y]) => __airStrings.feed([toNorm(mk(x, y, 60, 'point'))]), [f.x - f.w*1.4 + k*f.w*.35, f.y + 20]).then(() => p.waitForTimeout(34));
  const m1 = await p.evaluate(() => __airStrings.F.mask); await feed([]); await p.waitForTimeout(800);
  for (let k = 0; k <= 8; k++) await p.evaluate(([x, y]) => __airStrings.feed([toNorm(mk(x, y, 60, 'open'))]), [f.x - f.w*1.4 + k*f.w*.35, f.y + 20]).then(() => p.waitForTimeout(34));
  const m2 = await p.evaluate(() => __airStrings.F.mask);
  console.log('6) face swipe: pointing', m1 === m0 ? 'no change ✓' : 'changed ✗', '| open palm', m2 !== m1 ? 'changed ✓' : 'no change ✗');
  await feed([]);
  // 7) mask size choice
  await p.click('#camBtn'); await p.click('#maskSize button[data-z="s"]'); await p.waitForTimeout(300);
  await p.evaluate(() => { document.querySelector('#camMenu').hidden = true; }); await p.screenshot({ path: SHOTS + '/e-mask-s.png', clip: { x: 0, y: 0, width: 390, height: 330 } });
  await p.click('#camBtn'); await p.click('#maskSize button[data-z="m"]'); await p.waitForTimeout(300);
  await p.evaluate(() => { document.querySelector('#camMenu').hidden = true; }); await p.screenshot({ path: SHOTS + '/e-mask-m.png', clip: { x: 0, y: 0, width: 390, height: 330 } });
  console.log('7) mask size pref', await p.evaluate(() => JSON.parse(localStorage.getItem('airstrings.face')).size));
  // 8) one face: two hands
  await p.waitForTimeout(1500);
  console.log('8) one face → hands', await p.evaluate(() => __airStrings.HN.n));
  console.log('errors', p.errs);
  await b.close();
  // 8b) two faces in view: four hands, back to two needs a fresh camera, so only the rise is checked here
  const b2 = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + DIR + 'cam2.y4m'] });
  const q = await open(b2);
  await q.waitForFunction(() => __airStrings.F.det, null, { timeout: 60000 }); await q.waitForFunction(() => __airStrings.HN.n === 4, null, { timeout: 15000 }).catch(() => {});
  console.log('8b) two faces → hands', await q.evaluate(() => __airStrings.HN.n), '| hint', await q.textContent('#hint'));
  console.log('errors2', q.errs);
  await b2.close();
})().catch(e => { console.error('ERR', e); process.exit(1); });
