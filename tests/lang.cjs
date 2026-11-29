// part of the Air Strings smoke tests — run them with tests/run.sh (see tests/README.md)
// English by browser language, the switch on the start card and in the strings menu, and the choice kept after a reload.
const BASE = process.env.BASE || 'http://localhost:8765';
const { chromium, devices } = require('playwright');
const HANGUL = /[가-힣]/;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1, locale: 'en-US' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  let ok = true; const check = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) ok = false; };
  await p.goto(BASE + '/index.html'); await p.waitForTimeout(800);
  const vis = () => p.evaluate(() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()){ const n = w.currentNode, el = n.parentElement; if (!n.textContent.trim() || el.closest('[hidden],script,style,#langBtn,#langBtn2')) continue; if (getComputedStyle(el).display === 'none') continue; out.push(n.textContent.trim()); } return out; });
  let t = await vis();
  check(await p.evaluate(() => document.documentElement.lang) === 'en', 'English for an en-US browser');
  check(!t.some(x => HANGUL.test(x)), 'start card has no Korean text: ' + t.filter(x => HANGUL.test(x)).join(' | '));
  check(await p.textContent('#langBtn') === '한국어', 'switch offers 한국어');
  await p.click('#langBtn'); await p.waitForTimeout(200);
  check(await p.textContent('#startCam') === '카메라로 시작', 'switched to Korean');
  await p.reload(); await p.waitForTimeout(800);
  check(await p.evaluate(() => document.documentElement.lang) === 'ko', 'Korean kept after a reload');
  await p.click('#langBtn'); await p.click('#startTouch'); await p.waitForTimeout(800);
  t = await vis();
  check(!t.some(x => HANGUL.test(x)), 'stage in English: ' + t.filter(x => HANGUL.test(x)).join(' | '));
  check(await p.textContent('#instBtn span') === 'Harp', 'instrument chip in English');
  await p.click('#songBtn'); await p.waitForTimeout(150);
  const songs = await p.$$eval('#songMenu button', bs => bs.map(x => x.textContent));
  check(songs.includes('Twinkle Twinkle Little Star') && !songs.some(x => HANGUL.test(x)), 'song list in English');
  await p.evaluate(() => __airStrings.setLang('ko')); await p.waitForTimeout(150);
  check(await p.textContent('#instBtn span') === '하프', 'setLang("ko") on the stage');
  // demo captions run through the same strings (a local helper once shadowed the language one there)
  const p2 = await ctx.newPage(); p2.on('pageerror', e => errs.push(e.message));
  await p2.goto(BASE + '/index.html'); await p2.waitForTimeout(600); await p2.evaluate(() => localStorage.setItem('airstrings.lang', 'en')); await p2.reload(); await p2.waitForTimeout(600);
  await p2.click('#startDemo'); const caps = new Set();
  for (let i = 0; i < 16; i++){ await p2.waitForTimeout(500); caps.add(await p2.evaluate(() => document.querySelector('#hint') ? document.querySelector('#hint').textContent : '')); }
  const bad = [...caps].filter(x => HANGUL.test(x) || /NaN|undefined/.test(x));
  check(caps.size > 3 && !bad.length, `demo captions in English (${caps.size}) ` + bad.join(' | '));
  console.log('errors', errs); if (errs.length) ok = false;
  await b.close(); if (!ok) process.exit(1);
})();
