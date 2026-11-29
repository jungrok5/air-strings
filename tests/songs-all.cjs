// part of the Air Strings smoke tests — run them with tests/run.sh (see tests/README.md)
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
const FACE_DIR = process.env.FACE_DIR || path.join(__dirname, '.cache');
const SHOTS = process.env.SHOTS || path.join(__dirname, '.out');
require('fs').mkdirSync(SHOTS, { recursive: true });
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await (await b.newContext({ locale: 'ko-KR',  ...devices['iPhone 13'], deviceScaleFactor: 1 })).newPage();
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(BASE + '/index.html'); await p.waitForTimeout(500); await p.click('#startTouch'); await p.waitForTimeout(300);
  const info = await p.evaluate(() => __airStrings.SONGS.map(s => ({ ko: s.ko, n: s.notes.length, lo: Math.min(...s.notes), hi: Math.max(...s.notes), uniq: new Set(s.notes).size })));
  console.log('ranges ok:', info.every(s => s.lo >= 48 && s.hi <= 72), info.map(s => `${s.ko}:${s.uniq}`).join(' | '));
  await p.click('#songBtn'); await p.waitForTimeout(150); await p.screenshot({ path: SHOTS + '/s-menu.png' }); await p.click('#songBtn');
  const tap = async (x, y) => { await p.mouse.move(x, y - 22); await p.mouse.down(); for (let k = 1; k <= 5; k++) await p.mouse.move(x + 1, y - 22 + k*9); await p.mouse.up(); await p.waitForTimeout(120); };
  const play = async () => {
    for (let guard = 0; guard < 80; guard++) {
      const t = await p.evaluate(() => { const S = __airStrings.S; if (!S.song || S.song.done) return null; const m = __airStrings.SG(S.song.k).notes[S.song.i], s = S.strings.find(x => x.note === m && !x.dying); return { x: (s.a.x + s.b.x)/2*innerWidth, y: (s.a.y + s.b.y)/2*innerHeight }; });
      if (!t) break; await tap(t.x, t.y);
    }
    return p.evaluate(() => ({ i: __airStrings.S.song.i, done: __airStrings.S.song.done }));
  };
  const res = [];
  for (let k = 0; k < info.length; k++) {
    await p.evaluate(k => __airStrings.songStart(k), k); await p.waitForTimeout(1200);
    if (k === 6 || k === 13) await p.screenshot({ path: SHOTS + `/s-song${k}.png` });
    const r = await play(); res.push(`${info[k].ko} ${r.i}/${info[k].n}${r.done ? '✓' : '✗'}`);
  }
  console.log(res.join('\n'));
  // custom song
  await p.click('#songBtn'); await p.click('#songMenu button[data-i="new"]'); await p.waitForTimeout(150);
  await p.fill('#songText', '도레미 파솔 라시도\' 솔, 와와'); await p.waitForTimeout(100);
  console.log('bad msg:', await p.textContent('#songMsg'));
  await p.fill('#songTitle', '내 연습곡'); await p.fill('#songText', 'MML@t120l8o4edcdeee4ddd4eg4,o3c1;'); await p.waitForTimeout(100);
  console.log('ok msg:', await p.textContent('#songMsg'));
  await p.screenshot({ path: SHOTS + '/s-sheet.png' });
  await p.click('#songForm button[type=submit]'); await p.waitForTimeout(1200);
  console.log('custom started:', await p.evaluate(() => ({ k: __airStrings.S.song.k, name: __airStrings.SG(__airStrings.S.song.k).ko, notes: __airStrings.SG(__airStrings.S.song.k).notes })));
  console.log('custom play:', JSON.stringify(await play()));
  await p.reload(); await p.waitForTimeout(500); await p.click('#startTouch'); await p.waitForTimeout(300);
  await p.click('#songBtn'); await p.waitForTimeout(150);
  console.log('after reload menu has it:', await p.evaluate(() => [...document.querySelectorAll('#songMenu button')].some(b => b.textContent === '내 연습곡')));
  await p.screenshot({ path: SHOTS + '/s-menu2.png' });
  console.log('errors', errs); await b.close();
})().catch(e => { console.error('ERR', e); process.exit(1); });
