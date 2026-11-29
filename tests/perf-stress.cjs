// part of the Air Strings smoke tests — run them with tests/run.sh (see tests/README.md)
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
const FACE_DIR = process.env.FACE_DIR || path.join(__dirname, '.cache');
const SHOTS = process.env.SHOTS || path.join(__dirname, '.out');
require('fs').mkdirSync(SHOTS, { recursive: true });
// touch mode (no camera models): rendering + audio only. node stress2.cjs <url> <label> <thr>
const { chromium, devices } = require('playwright');
const [url0, label = 'perf', thr = '1'] = process.argv.slice(2); const url = url0 || BASE + '/index.html';
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ locale: 'ko-KR',  ...devices['iPhone 13'] }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url); await p.waitForTimeout(500); await p.click('#startTouch'); await p.waitForTimeout(300);
  await p.evaluate(() => { const A = __airStrings; document.querySelector('#clear').click(); document.querySelector('#beatBtn').click();
    // a mask drawn as if a face were found, so the mask layer and the dark bed under strings are both in play
    A.S.mode = 'cam'; A.F.mode = 'mask'; A.F.mask = 4; A.feedFace([{ boundingBox: { originX: 520, originY: 200, width: 240, height: 250 }, keypoints: [] }]);
    const c = document.querySelector('#fx'), W = innerWidth, H = innerHeight, ev = (t, id, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, clientX: x, clientY: y, bubbles: true, pointerType: 'touch' }));
    setTimeout(() => {
      for (let i = 0; i < 40; i++){ const y0 = H*.14 + (H*.62)*(i/40), x0 = 10 + (i % 3)*30, x1 = W - 10 - (i % 4)*25, y1 = y0 + ((i % 5) - 2)*14;
        ev('pointerdown', 200 + i*2, x0, y0); ev('pointerdown', 201 + i*2, x0 + 20, y0); ev('pointermove', 201 + i*2, x1, y1); ev('pointerup', 201 + i*2, x1, y1); ev('pointerup', 200 + i*2, x0, y0); }
      window.__strum = 0; let k = 0;
      setInterval(() => { for (let f = 0; f < 3; f++){ const x = 30 + ((k*3 + f) % 7)*48, id = 10 + f; ev('pointerdown', id, x, 50); for (let y = 50; y <= H - 150; y += 70) ev('pointermove', id, x + (f - 1)*6, y); ev('pointerup', id, x, H - 150); } k++; window.__strum++; }, 80);
    }, 300); });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: SHOTS + `/st2-${label}.png` });
  if (+thr > 1){ const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: +thr }); }
  await p.waitForTimeout(2000);
  const d = await p.evaluate(() => new Promise(res => { const d = []; let last = performance.now(), t0 = last; const f = now => { d.push(now - last); last = now; if (now - t0 < 6000) requestAnimationFrame(f); else res(d); }; requestAnimationFrame(f); }));
  const s = d.slice().sort((a, b) => a - b), avg = d.reduce((a, b) => a + b, 0)/d.length;
  const info = await p.evaluate(() => ({ strings: __airStrings.S.strings.filter(x => !x.dying).length, sparks: __airStrings.S.sparks.length, voices: __airStrings.voices(), dpr: __airStrings.Q ? __airStrings.Q.dpr : 2, strums: window.__strum }));
  console.log(`${label} (cpu x${thr}): ${(1000/avg).toFixed(1)} fps · avg ${avg.toFixed(1)}ms · p95 ${s[Math.floor(s.length*.95)].toFixed(1)}ms · ${JSON.stringify(info)}`, errs.length ? errs : '');
  await b.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
