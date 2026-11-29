#!/usr/bin/env bash
# Air Strings smoke tests: serves the page, prepares fake camera videos, runs every script in a headless Chromium,
# and fails on a page error, a script error or a line marked ✗ / FAIL. See tests/README.md.
set -u
cd "$(dirname "$0")/.."
PORT=${PORT:-8765}
export BASE=${BASE:-http://localhost:$PORT}
CACHE=tests/.cache; mkdir -p "$CACHE"; export FACE_DIR="$PWD/$CACHE"
python3 -m http.server "$PORT" >/dev/null 2>&1 & SRV=$!
trap 'kill $SRV 2>/dev/null' EXIT
sleep 1

# A fake camera for the face tests: MediaPipe's own test portrait (downloaded here, never committed),
# once on its own and twice side by side (two faces → four hands).
FACE=0
if command -v ffmpeg >/dev/null; then
  [ -s "$CACHE/portrait.jpg" ] || curl -sSfL -o "$CACHE/portrait.jpg" https://storage.googleapis.com/mediapipe-assets/portrait.jpg
  if [ -s "$CACHE/portrait.jpg" ]; then
    [ -s "$CACHE/cam.y4m" ] || ffmpeg -v error -y -loop 1 -i "$CACHE/portrait.jpg" -t 2 -r 15 -vf "scale=640:480:force_original_aspect_ratio=increase,crop=640:480,format=yuv420p" "$CACHE/cam.y4m"
    [ -s "$CACHE/cam2.y4m" ] || ffmpeg -v error -y -loop 1 -i "$CACHE/portrait.jpg" -loop 1 -i "$CACHE/portrait.jpg" -t 2 -r 15 -filter_complex \
      "[0:v]scale=320:480:force_original_aspect_ratio=increase,crop=320:480[a];[1:v]scale=320:480:force_original_aspect_ratio=increase,crop=320:480[b];[a][b]hstack,format=yuv420p" "$CACHE/cam2.y4m"
    FACE=1
  fi
fi
[ $FACE = 1 ] || echo "(ffmpeg or the test portrait is missing: face tests are skipped)"

fail=0
for t in ${TESTS:-basic lang edit-mode pads move-strings-audio songs-saves-bow-record songs-all sheet-formats demo-record-midi-links flash layouts face-covers face-changing}; do
  case $t in face-*|edit-mode) if [ $FACE != 1 ]; then echo "-- skip $t"; continue; fi;; esac
  echo "== $t"
  out=$(node "tests/$t.cjs" 2>&1); code=$?
  echo "$out"
  if [ $code -ne 0 ] || echo "$out" | grep -qE "✗|PAGEERR|^ERR|^FAIL" || ! echo "$out" | grep -qE "errors \[\]"; then echo "!! $t failed"; fail=1; fi
done
[ $fail = 0 ] && echo "all passed" || echo "some failed"
exit $fail
