# Air Strings

휴대폰 카메라 앞 허공에 빛의 줄을 걸고, 손가락으로 튕겨 연주하는 웹 악기입니다.
앱 설치 없이 모바일 브라우저(iPhone Safari, Android Chrome)에서 돌아가고, 손 추적은 기기 안에서만 처리됩니다.

## 연주법

| 동작 | 결과 |
|---|---|
| 양손 엄지·검지를 집은 채 벌렸다가 놓기 | 두 손 사이에 줄이 걸림 |
| 검지(또는 중지)로 줄을 긋고 지나가기 | 튕기기. 빠르게 그을수록 큰 소리 |
| 줄의 높이 | 음높이. 위로 갈수록 높은 음, 비스듬한 줄은 튕기는 자리마다 음이 다름 |
| 손바닥을 펴고 0.6초 멈춘 뒤 손 돌리기 | 악기 바퀴가 돌아감. 주먹을 쥐면 확정 |
| 줄 위에서 주먹 쥐기 | 그 줄 지우기 |
| 두 손가락으로 화면 짚기 / 한 손가락으로 쓸기 | 터치로 줄 걸기 / 튕기기 |

- 악기 7종: 하프, 가야금(농현 떨림), 칼림바, 마림바, 유리벨, 신스, 드럼(높이마다 킥·탐·스네어·클랩·하이햇). 줄마다 걸 때 고른 악기가 남아서 여러 악기를 섞어 걸 수 있습니다.
- 음계: 펜타토닉, 평조, 계면조, 장조, 블루스. 어떤 줄을 튕겨도 음계 밖 음이 나지 않습니다.
- 루프: 한 번 누르면 녹음, 다시 누르면 반복 재생. 재생 중에 튕기면 겹쳐 녹음됩니다.

## 기술

- 카메라 `getUserMedia` (https에서만 동작)
- 손 21개 관절 추적: [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) (Apache-2.0), WASM과 GPU로 브라우저에서 실행
- 소리: Web Audio로 직접 합성(카플러스-스트롱 현, 가산 합성, FM 벨, 신스, 드럼). 음원 파일이 없습니다
- 그림: Canvas 2D, 빌드 도구 없이 `index.html` 한 파일

## 실행

GitHub Pages(Settings → Pages → Deploy from a branch → `main` / root)로 열면 됩니다.
로컬에서는 `python3 -m http.server` 후 `http://localhost:8000` (localhost는 카메라가 허용됩니다).

## 영감

윤희성 님의 영상 https://www.facebook.com/share/v/1CJgfM5XYg/ 에서 아이디어를 얻었고, 코드는 새로 작성했습니다.
