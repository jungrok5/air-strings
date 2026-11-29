// part of the Air Strings smoke tests — run them with tests/run.sh (see tests/README.md)
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
const FACE_DIR = process.env.FACE_DIR || path.join(__dirname, '.cache');
const SHOTS = process.env.SHOTS || path.join(__dirname, '.out');
require('fs').mkdirSync(SHOTS, { recursive: true });
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const p = await (await b.newContext({ locale: 'ko-KR',  ...devices['iPhone 13'], deviceScaleFactor: 1, permissions: ['camera'] })).newPage();
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(BASE + '/index.html'); await p.waitForTimeout(400);
  await p.click('#startCam'); await p.waitForFunction(() => document.querySelector('#sheet').hidden, null, { timeout: 90000 });
  await p.evaluate(() => { __airStrings.S.fakeMode = true; __airStrings.S.hands = []; __airStrings.padEditToggle(true); });
  const W = 390, H = 664;
  const str = () => p.evaluate(() => __airStrings.S.strings.filter(s => !s.dying).map(s => ({ id: s.id, a: [Math.round(s.a.x*390), Math.round(s.a.y*664)], b: [Math.round(s.b.x*390), Math.round(s.b.y*664)] })));
  let S0 = await str(); console.log('start', S0.length, JSON.stringify(S0[0]));
  // 1) touch: drag string 0's end a to a new spot
  const s0 = S0[0];
  await p.mouse.move(s0.a[0], s0.a[1]); await p.mouse.down(); for (let k = 1; k <= 8; k++) await p.mouse.move(s0.a[0] + k*5, s0.a[1] + k*12); 
  await p.screenshot({ path: SHOTS + '/g-drag.png' }); await p.mouse.up(); await p.waitForTimeout(100);
  let S1 = await str(); console.log('1) end drag', JSON.stringify(S1.find(s => s.id === s0.id)));
  // 2) long-press the middle of string 1 and carry it down 60px
  const s1 = S1[1], mx = (s1.a[0] + s1.b[0])/2, my = (s1.a[1] + s1.b[1])/2;
  await p.mouse.move(mx, my); await p.mouse.down(); await p.waitForTimeout(500);
  for (let k = 1; k <= 6; k++) await p.mouse.move(mx, my + k*10); await p.mouse.up(); await p.waitForTimeout(100);
  let S2 = await str(); console.log('2) carry', JSON.stringify(s1), '->', JSON.stringify(S2.find(s => s.id === s1.id)));
  // 3) touch: drag string 2's end b onto the bin → deleted
  const bin = await p.evaluate(() => __airStrings.binPos()); const s2 = S2[2];
  await p.mouse.move(s2.b[0], s2.b[1]); await p.mouse.down(); for (let k = 1; k <= 10; k++) await p.mouse.move(s2.b[0] + (bin.x - s2.b[0])*k/10, s2.b[1] + (bin.y - s2.b[1])*k/10);
  await p.screenshot({ path: SHOTS + '/g-bin.png' }); await p.mouse.up(); await p.waitForTimeout(500);
  let S3 = await str(); console.log('3) bin', S2.length, '->', S3.length, S3.some(s => s.id === s2.id) ? 'still there' : 'deleted');
  // 4) hands: a pinch on string 0's end moves it; a second hand pinching at once makes a new string instead
  await p.addScriptTag({ content: `
    window.mk = (cx, cy, s, pose) => { let P = [[0,1],[-.35,.75],[-.6,.5],[-.75,.25],[-.85,.05],[-.3,0],[-.33,-.4],[-.35,-.65],[-.36,-.9],[-.05,0],[-.05,-.45],[-.05,-.75],[-.05,-1],[.18,0],[.19,-.4],[.2,-.65],[.21,-.9],[.4,.05],[.42,-.25],[.44,-.5],[.45,-.7]];
      if (pose==='pinch'){ P[4]=[-.45,-.35]; P[8]=[-.45,-.35]; P[7]=[-.42,-.5]; P[6]=[-.36,-.35]; P[3]=[-.6,-.1]; }
      return P.map(([x,y]) => ({x: cx + x*s, y: cy + s + (y-1)*s})); };
    window.toNorm = pts => { const v=document.querySelector('#cam'), W=innerWidth, H=innerHeight, vw=v.videoWidth||1280, vh=v.videoHeight||720, sc=Math.max(W/vw,H/vh), dw=vw*sc, dh=vh*sc, ox=(W-dw)/2, oy=(H-dh)/2, m=__airStrings.S.mirror;
      return pts.map(q => { let x=(q.x-ox)/dw; if (m) x=1-x; return {x, y:(q.y-oy)/dh, z:0}; }); };
    // place a pinching hand so its pinch point lands on (x, y)
    window.handAt = (x, y, pose, s = 70) => mk(x + .45*s, y + .35*s - 0, s, pose).map(q => q);`});
  const feed = async hands => { await p.evaluate(h => __airStrings.feed(h.map(a => toNorm(handAt(...a)))), hands); await p.waitForTimeout(34); };
  const t = (await str())[0];
  for (let k = 0; k < 3; k++) await feed([[t.b[0] + 40, t.b[1] + 40, 'open']]);
  await feed([[t.b[0], t.b[1], 'pinch']]); console.log('dbg', await p.evaluate(() => { const A = __airStrings, h = A.S.hands[0]; return JSON.stringify({ n: A.S.hands.length, pinch: h && h.pinch, pp: h && [h.pinchPt.x|0, h.pinchPt.y|0], grab: !!A.S.grab, live: !!A.S.live, wheel: !!A.S.wheel, ptrs: 0 }); }));
  for (let k = 0; k < 9; k++) await feed([[t.b[0], t.b[1], 'pinch']]);
  for (let k = 0; k <= 10; k++) await feed([[t.b[0] - k*8, t.b[1] + k*10, 'pinch']]);
  console.log('4a) grabbing', await p.evaluate(() => __airStrings.S.grab && __airStrings.S.grab.part));
  for (let k = 0; k < 6; k++) await feed([[t.b[0] - 80, t.b[1] + 100, 'open']]);
  await p.waitForTimeout(100);
  console.log('4a) hand end move', JSON.stringify(t.b), '->', JSON.stringify((await str()).find(s => s.id === t.id).b));
  await feed([]); await feed([]);
  const n0 = (await str()).length; const u = (await str())[0];
  for (let k = 0; k < 3; k++) await feed([[u.a[0], u.a[1] + 50, 'open'], [300, 600, 'open']]);
  for (let k = 0; k < 12; k++) await feed([[u.a[0], u.a[1], 'pinch'], [300, 600, 'pinch']]);
  for (let k = 0; k <= 10; k++) await feed([[u.a[0] - k*4, u.a[1], 'pinch'], [300 - k*2, 600 - k*20, 'pinch']]);
  for (let k = 0; k < 6; k++) await feed([[u.a[0] - 40, u.a[1], 'pinch'], [280, 400, 'open']]);
  await p.waitForTimeout(200);
  const after = await str();
  console.log('4b) both hands at once: strings', n0, '->', after.length, '| first end unchanged:', JSON.stringify(after.find(s => s.id === u.id).a) === JSON.stringify(u.a));
  await feed([]);
  // 5) audio released when leaving, back on tap; idle suspend and wake on pluck
  await p.evaluate(() => __airStrings.padEditToggle(false));
  await p.click('#beatBtn'); await p.waitForTimeout(400);
  await p.evaluate(() => __airStrings.pageAway());
  console.log('5) away:', await p.evaluate(() => ({ ctx: !!__airStrings.A.ctx, beat: __airStrings.BK.on, cam: !!document.querySelector('#cam').srcObject })));
  await p.evaluate(() => __airStrings.pageBack()); await p.waitForTimeout(800);
  await p.mouse.click(200, 300); await p.waitForTimeout(200);
  console.log('5) back + tap:', await p.evaluate(() => ({ ctx: __airStrings.A.ctx && __airStrings.A.ctx.state, cam: !!document.querySelector('#cam').srcObject })));
  await p.evaluate(() => { __airStrings.A.lastSound = performance.now() - 61000; }); await p.waitForTimeout(300);
  console.log('5) idle:', await p.evaluate(() => __airStrings.A.ctx.state));
  await p.evaluate(() => { const s = __airStrings.S.strings.find(x => !x.dying); s.held = false; });
  const v = (await str())[0]; await p.evaluate(() => { __airStrings.S.fakeMode = true; });
  await p.evaluate(([x1, y1, x2, y2]) => { const c = document.querySelector('#fx'), ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: 77, clientX: x, clientY: y, bubbles: true, pointerType: 'touch' }));
    ev('pointerdown', (x1+x2)/2 + 30, Math.min(y1,y2) - 60); for (let k = 1; k <= 8; k++) ev('pointermove', (x1+x2)/2 + 30, Math.min(y1,y2) - 60 + k*20); ev('pointerup', (x1+x2)/2 + 30, Math.min(y1,y2) + 100); }, [v.a[0], v.a[1], v.b[0], v.b[1]]);
  await p.waitForTimeout(300);
  console.log('5) after pluck:', await p.evaluate(() => __airStrings.A.ctx.state));
  console.log('errors', errs);
  await b.close();
})().catch(e => { console.error('ERR', e); process.exit(1); });
