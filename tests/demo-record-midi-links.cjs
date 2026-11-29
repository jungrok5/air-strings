// part of the Air Strings smoke tests — run them with tests/run.sh (see tests/README.md)
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
const FACE_DIR = process.env.FACE_DIR || path.join(__dirname, '.cache');
const SHOTS = process.env.SHOTS || path.join(__dirname, '.out');
require('fs').mkdirSync(SHOTS, { recursive: true });
const { chromium, devices } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ locale: 'ko-KR',  ...devices['iPhone 13'], deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(BASE + '/index.html'); await p.waitForTimeout(500);
  await p.screenshot({ path: SHOTS + '/d0-sheet.png' });
  // 1) demo
  await p.click('#startDemo');
  const marks = [1.0, 2.6, 4.6, 7.2, 10.4, 13.2, 15.3, 16.6, 18.5];
  const t0 = Date.now(); const log = [];
  for (const m of marks) {
    while ((Date.now() - t0)/1000 < m) await p.waitForTimeout(40);
    log.push(await p.evaluate(() => { const A = __airStrings; return { t: ((performance.now() - A.DEMO.t0)/1000).toFixed(1), strings: A.S.strings.filter(s => !s.dying).length, inst: A.INST[A.S.inst].ko, wheel: !!A.S.wheel, mask: A.F.mask, cap: document.querySelector('#hint').textContent }; }));
    await p.screenshot({ path: SHOTS + `/d-${m}.png` });
  }
  await p.waitForFunction(() => !__airStrings.DEMO.on, null, { timeout: 15000 });
  console.log(log.map(l => JSON.stringify(l)).join('\n'));
  console.log('after demo', await p.evaluate(() => ({ sheet: !document.querySelector('#sheet').hidden, mode: __airStrings.S.mode, inst: __airStrings.S.inst, strings: __airStrings.S.strings.length, btn: document.querySelector('#startDemo').textContent })));

  // 2) start touch, backing + record with settings (15 s, countdown, 9:16)
  await p.click('#startTouch'); await p.waitForTimeout(400);
  await p.click('#beatBtn'); await p.waitForTimeout(800);
  await p.click('#rec'); await p.waitForTimeout(150);
  await p.click('#recLen button[data-l="15"]');
  await p.screenshot({ path: SHOTS + '/d-recmenu.png' });
  console.log('rec prefs', await p.evaluate(() => __airStrings.RP));
  await p.click('#recGo'); await p.waitForTimeout(1500);
  await p.screenshot({ path: SHOTS + '/d-countdown.png' });
  await p.waitForFunction(() => !!__airStrings.R.rec, null, { timeout: 5000 });
  const tap = async (x) => { await p.mouse.move(x, 120); await p.mouse.down(); for (let y = 120; y <= 560; y += 40) await p.mouse.move(x, y); await p.mouse.up(); };
  for (let k = 0; k < 5; k++) { await tap(60 + k*60); await p.waitForTimeout(300); }
  await p.screenshot({ path: SHOTS + '/d-flash.png' });
  const frame = await p.evaluate(() => __airStrings.composeCanvas().toDataURL('image/jpeg', .85));
  fs.writeFileSync(SHOTS + '/d-recframe.jpg', Buffer.from(frame.split(',')[1], 'base64'));
  await p.waitForFunction(() => !document.querySelector('#recSheet').hidden, null, { timeout: 20000 });
  const rec = await p.evaluate(() => { const A = __airStrings, ev = A.R.midi; return { size: A.R.blob.size, w: A.composeCanvas().width, h: A.composeCanvas().height, midi: ev.length, kit: ev.filter(e => e.kit).length, bass: ev.filter(e => e.bass).length, notes: ev.filter(e => e.inst != null).length, midiBtn: !document.querySelector('#recMidi').hidden, note: document.querySelector('#recNote').textContent }; });
  console.log('record', JSON.stringify(rec));
  // MIDI bytes: parse header + count note-ons
  const mb = await p.evaluate(() => Array.from(__airStrings.midiBytes(__airStrings.R.midi)));
  const buf = Buffer.from(mb); fs.writeFileSync(SHOTS + '/out.mid', buf);
  const tracks = buf.readUInt16BE(10); let pos = 14, noteOns = 0;
  for (let i = 0; i < tracks; i++) { const id = buf.toString('ascii', pos, pos + 4), len = buf.readUInt32BE(pos + 4); if (id !== 'MTrk') throw new Error('bad chunk');
    let q = pos + 8, end = q + len, run = 0;
    while (q < end) { let d = 0, c; do { c = buf[q++]; d = (d << 7) | (c & 127); } while (c & 128);
      let st = buf[q]; if (st === 0xFF) { const l = buf[q + 2]; q += 3 + l; continue; } q++;
      const hi = st & 0xF0; if (hi === 0x90) { noteOns++; q += 2; } else if (hi === 0x80) q += 2; else if (hi === 0xC0) q += 1; else throw new Error('status ' + st.toString(16)); }
    pos = end; }
  console.log('midi file', buf.toString('ascii', 0, 4), 'tracks', tracks, 'note-ons', noteOns, 'bytes', buf.length);
  await p.click('#recClose');
  await p.click('#beatBtn');

  // 3) share link: custom song + layout → open in a fresh context
  await p.evaluate(() => __airStrings.songStart(3)); await p.waitForTimeout(500);
  const code = await p.evaluate(() => __airStrings.shareCode());
  console.log('share code length', code.length);
  const p2 = await (await b.newContext({ locale: 'ko-KR',  ...devices['iPhone 13'], deviceScaleFactor: 1 })).newPage();
  p2.on('pageerror', e => errs.push('P2 ' + e.message));
  await p2.goto(BASE + '/index.html#s=' + code); await p2.waitForTimeout(500);
  console.log('status', await p2.textContent('#status'));
  await p2.click('#startTouch'); await p2.waitForTimeout(500);
  console.log('shared', await p2.evaluate(() => ({ strings: __airStrings.S.strings.length, song: __airStrings.S.song && __airStrings.SG(__airStrings.S.song.k).ko, hash: location.hash, hint: document.querySelector('#hint').textContent })));
  console.log('errors', errs);
  await b.close();
})().catch(e => { console.error('ERR', e); process.exit(1); });
