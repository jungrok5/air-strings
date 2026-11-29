# 테스트 (Smoke tests)

`index.html`을 헤드리스 Chromium에서 열어 실제로 손가락·손동작·카메라를 흉내 내며 기능을 하나씩 돌려 보는 스크립트들입니다.
기능을 고친 뒤 이걸 돌리면 예전 기능이 깨졌는지 바로 보입니다.

```bash
npm install          # playwright
npx playwright install chromium   # 브라우저가 없을 때만
npm test             # = bash tests/run.sh
TESTS="pads edit-mode" npm test   # 일부만
```

- 필요한 것: Node 18+, Playwright, Python 3(로컬 서버), 인터넷(MediaPipe 모델을 CDN에서 받음). 얼굴 테스트에는 `ffmpeg`도 필요합니다(없으면 건너뜀).
- 얼굴 테스트용 가짜 카메라는 MediaPipe가 공개한 테스트 사진을 실행할 때 `tests/.cache/`에 받아서 만듭니다. 저장소에는 넣지 않습니다.
- 스크린샷은 `tests/.out/`에 저장됩니다(커밋하지 않음).
- 각 스크립트는 결과를 줄마다 출력합니다. `run.sh`는 페이지 오류, 스크립트 오류, `✗`/`FAIL`이 찍힌 줄이 있으면 실패로 봅니다. 나머지 값(예: 줄 개수)은 출력을 보고 확인하세요.

| 스크립트 | 확인하는 것 |
|---|---|
| `basic` | 줄 걸기(편집), 튕기기, 악기 바퀴, 주먹이 줄을 지우지 않음, 루프, 터치 줄 |
| `lang` | 브라우저 언어가 영어면 영어로 시작, 시작 화면·무대에 한글이 남지 않음, 전환 버튼, 새로고침 뒤에도 고른 언어 유지 (다른 테스트는 `locale: ko-KR`로 한국어 화면을 봄) |
| `edit-mode` | 연주 중엔 줄이 안 생김, 0.3초 멈춰야 줄, 0.2초 멈춰야 잡기, 바퀴는 편집에서만, 손바닥으로만 변검, 가면 크기, 얼굴 2개면 손 4개 |
| `pads` | 패드 켜기·치기, 손으로 빠르게 들어올 때만 침, 배치 편집, 루프, 저장·링크 |
| `move-strings-audio` | 줄 옮기기·휴지통, 페이지를 떠나면 소리·카메라 놓기, 조용하면 쉬기 |
| `songs-saves-bow-record` | 곡 완주, 저장·불러오기, 첼로 활, 녹화, 새로고침 복원 |
| `songs-all` | 내장 14곡 완주, 직접 입력한 곡 |
| `sheet-formats` | 계이름·MML·RTTTL·ABC·원신·Sky 악보 읽기 |
| `demo-record-midi-links` | 데모, 9:16 녹화, MIDI 파일 구조, 도전 링크 |
| `flash`, `layouts` | 번쩍 효과, 세 가지 화면 크기에서 가로 넘침 없음 |
| `face-covers`, `face-changing` | 가면·모자이크·흐림·카메라 숨기기, 변검 |
| `perf-stress` | (따로 실행) 줄 40개 + 가면 + 반주 + 손가락 3개 연타의 초당 프레임: `node tests/perf-stress.cjs "" label 4` |

English: `npm test` serves the page, fakes touches, hand landmarks and a camera (a MediaPipe test portrait, fetched at run time), runs each script and fails on page errors or lines marked ✗/FAIL.
