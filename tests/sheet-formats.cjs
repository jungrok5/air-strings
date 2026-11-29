// part of the Air Strings smoke tests — run them with tests/run.sh (see tests/README.md)
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765';
const FACE_DIR = process.env.FACE_DIR || path.join(__dirname, '.cache');
const SHOTS = process.env.SHOTS || path.join(__dirname, '.out');
require('fs').mkdirSync(SHOTS, { recursive: true });
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ locale: 'ko-KR' });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '/index.html'); await p.waitForTimeout(400);
  const TW = [60,60,67,67,69,69,67];
  const cases = [
    ['계이름', '도도솔솔라라솔', TW],
    ['계이름 옥타브', "솔, 도 도' 파# 시♭,", [55,60,72,66,58]],
    ['음이름', 'C4 C4 G4 G4 A4 A4 G4', TW],
    ['MML', 'MML@t120l4o4ccggaag2,o3c1;', TW],
    ['MML 무접두', 't120 l8 o4 c4c4g4g4a4a4g2', TW],
    ['MML 옥타브·타이·반음', 'MML@o4 l8 c&c8 > c < b- e+ r4 n60;', [60,72,70,65,72]],
    ['RTTTL', 'Twinkle:d=4,o=5,b=120:c,c,g,g,a,a,2g', TW],
    ['ABC', 'X:1\nT:Twinkle\nM:4/4\nL:1/4\nK:C\nCCGG|AAG2|', TW],
    ['ABC 조표·임시표 (c\' 때문에 한 옥타브 내림)', 'X:1\nK:G\nFGA =F|F ^C _B c\'', [54,55,57,53,54,49,58,72]],
    ['ABC 화음', 'X:1\nK:C\n[CEG] "Am"A, z2 B', [67,57,71]],
    ['원신 건반', 'A A G G H H G', TW],
    ['원신 소문자·화음', 'aa gg [hz] / g', [60,60,67,67,69,67]],
    ['Sky JSON', '[{"name":"Twinkle","songNotes":[{"time":0,"key":"1Key0"},{"time":500,"key":"1Key0"},{"time":1000,"key":"1Key4"},{"time":1000,"key":"2Key1"},{"time":1500,"key":"1Key4"}]}]', [60,60,67,67]],
    ['범위 밖 MML', 'MML@o6 c e g >c', [60,64,67,72]],
  ];
  for (const [name, text, want] of cases) {
    const r = await p.evaluate(t => __airStrings.parseSong(t), text);
    const ok = JSON.stringify(r.notes) === JSON.stringify(want.map(n => n));
    console.log((ok ? 'ok  ' : 'FAIL') + ` ${name} [${r.fmt}] ${JSON.stringify(r.notes)}${ok ? '' : ' want ' + JSON.stringify(want)} shift=${r.shift} folded=${r.folded} bad=${JSON.stringify(r.bad)} title=${r.title || ''}`);
  }
  console.log('errors', errs); await b.close();
})();
