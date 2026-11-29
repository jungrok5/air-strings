// part of the Air Strings smoke tests — run them with tests/run.sh (see tests/README.md)
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
const FACE_DIR = process.env.FACE_DIR || path.join(__dirname, '.cache');
const SHOTS = process.env.SHOTS || path.join(__dirname, '.out');
require('fs').mkdirSync(SHOTS, { recursive: true });
const { chromium, devices } = require('playwright');
const fs = require('fs');
const OUT = SHOTS;
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ locale: 'ko-KR',  ...devices['iPhone 13'], deviceScaleFactor: 1, permissions: ['camera'] });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(BASE + '/index.html'); await p.waitForTimeout(800);
  await p.click('#startCam');
  await p.waitForFunction(() => document.querySelector('#sheet').hidden, null, { timeout: 90000 });
  await p.evaluate(() => { __airStrings.S.fakeMode = true; });
  const tap = async (x1, y1, x2, y2) => { await p.mouse.move(x1, y1); await p.mouse.down(); const n = 6; for (let k = 1; k <= n; k++) await p.mouse.move(x1 + (x2-x1)*k/n, y1 + (y2-y1)*k/n); await p.mouse.up(); await p.waitForTimeout(140); };

  // 1) song: pluck whatever string is the target until done
  await p.click('#songBtn'); await p.waitForTimeout(150);
  await p.screenshot({ path: OUT + '/n1-songmenu.png' });
  await p.click('#songMenu button[data-i="0"]'); await p.waitForTimeout(700);
  await p.screenshot({ path: OUT + '/n2-song.png' });
  const total = await p.evaluate(() => __airStrings.SONGS[0].notes.length);
  for (let k = 0; k < total; k++) {
    const t = await p.evaluate(() => { const S = __airStrings.S, m = __airStrings.SONGS[S.song.k].notes[S.song.i], s = S.strings.find(x => x.note === m && !x.dying); return { x: (s.a.x + s.b.x)/2*innerWidth, y: (s.a.y + s.b.y)/2*innerHeight }; });
    await tap(t.x, t.y - 25, t.x + 2, t.y + 25);
    if (k === 6) await p.screenshot({ path: OUT + '/n3-song-mid.png' });
  }
  console.log('1) song', await p.evaluate(() => ({ i: __airStrings.S.song.i, done: __airStrings.S.song.done })));
  await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/n4-song-done.png' });

  // 2) save it, clear, load it back
  await p.click('#savesBtn'); await p.waitForTimeout(150);
  await p.fill('#saveName', '별 계단'); await p.click('#saveForm button');
  await p.waitForTimeout(150); await p.screenshot({ path: OUT + '/n5-saves.png' });
  await p.click('#saveClose');
  await p.evaluate(() => document.querySelector('#clear').click()); await p.waitForTimeout(500);
  const afterClear = await p.evaluate(() => __airStrings.S.strings.length);
  await p.click('#savesBtn'); await p.click('#saveList li button'); await p.waitForTimeout(300);
  const loaded = await p.evaluate(() => __airStrings.S.strings.filter(s => !s.dying).map(s => s.note));
  console.log('2) save/load', { afterClear, loaded });

  // 3) bow: cello, a long string, rub along it
  await p.click('#songBtn'); await p.click('#songMenu button[data-i="-1"]');
  await p.evaluate(() => document.querySelector('#clear').click()); await p.waitForTimeout(450);
  await p.click('#instBtn'); await p.click('#menu button[data-i="6"]'); await p.evaluate(() => __airStrings.padEditToggle(true));
  await p.evaluate(() => { const c = document.querySelector('#fx'), ev = (t, id, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, clientX: x, clientY: y, bubbles: true, pointerType: 'touch' }));
    ev('pointerdown', 21, 40, 420); ev('pointerdown', 22, 60, 300); for (let k = 0; k < 8; k++) ev('pointermove', 22, 60 + k*40, 300 - k*4); ev('pointerup', 22, 350, 268); ev('pointerup', 21, 40, 420); });
  await p.waitForTimeout(200);
  const bowS = await p.evaluate(() => __airStrings.S.strings.filter(s => !s.dying).map(s => ({ inst: s.inst, a: s.a, b: s.b })));
  // rub: move the mouse back and forth along the string, just on it
  const A0 = { x: bowS[0].a.x*390, y: bowS[0].a.y*664 }, B0 = { x: bowS[0].b.x*390, y: bowS[0].b.y*664 };
  await p.mouse.move(A0.x + (B0.x-A0.x)*.3, A0.y + (B0.y-A0.y)*.3 + 4); await p.mouse.down();
  let maxE = 0;
  for (let k = 0; k < 40; k++) { const u = .3 + .4*Math.abs(Math.sin(k/4)); await p.mouse.move(A0.x + (B0.x-A0.x)*u, A0.y + (B0.y-A0.y)*u + 4); await p.waitForTimeout(16); maxE = Math.max(maxE, await p.evaluate(() => __airStrings.S.strings.find(s => !s.dying).bowE)); }
  await p.screenshot({ path: OUT + '/n6-bow.png' });
  await p.mouse.up(); await p.waitForTimeout(2200);
  const bowAfter = await p.evaluate(() => { const s = __airStrings.S.strings.find(s => !s.dying); return { e: s.bowE, voice: !!s.bowV }; });
  console.log('3) bow', { inst: bowS.map(s => s.inst), maxE: +maxE.toFixed(2), after: bowAfter });

  await p.evaluate(() => __airStrings.padEditToggle(false));
  // 4) record: 2.5 s with plucks, then stop
  await p.click('#instBtn'); await p.click('#menu button[data-i="0"]');
  await p.evaluate(() => { const c = document.querySelector('#fx'), ev = (t, id, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, clientX: x, clientY: y, bubbles: true, pointerType: 'touch' }));
    ev('pointerdown', 31, 40, 520); ev('pointerdown', 32, 60, 500); for (let k = 0; k < 8; k++) ev('pointermove', 32, 60 + k*40, 500); ev('pointerup', 32, 350, 500); ev('pointerup', 31, 40, 520); });
  await p.evaluate(() => { __airStrings.RP.count = false; __airStrings.RP.short = false; }); await p.click('#rec'); await p.click('#recGo');
  for (let k = 0; k < 6; k++) { await tap(80 + k*40, 230, 80 + k*40, 560); await p.waitForTimeout(250); }
  const shot = await p.evaluate(() => __airStrings.composeCanvas().toDataURL('image/png'));
  fs.writeFileSync(OUT + '/n7-recframe.png', Buffer.from(shot.split(',')[1], 'base64'));
  await p.click('#rec'); await p.waitForTimeout(800);
  const rec = await p.evaluate(() => ({ sheet: !document.querySelector('#recSheet').hidden, size: __airStrings.R.blob?.size, type: __airStrings.R.blob?.type, ext: __airStrings.R.ext }));
  console.log('4) record', rec);
  await p.screenshot({ path: OUT + '/n8-recsheet.png' });
  await p.click('#recClose');

  // 5) reload: last state comes back
  await p.waitForTimeout(800);
  const before = await p.evaluate(() => __airStrings.S.strings.filter(s => !s.dying).length);
  await p.reload(); await p.waitForTimeout(600); await p.click('#startTouch'); await p.waitForTimeout(500);
  console.log('5) restore', before, '->', await p.evaluate(() => __airStrings.S.strings.length), await p.textContent('#hint'));
  console.log('errors', errs);
  await b.close();
})().catch(e => { console.error('ERR', e); process.exit(1); });
