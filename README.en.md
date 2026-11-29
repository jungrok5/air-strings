# Air Strings

[한국어](README.md) · **English**

A web instrument you play in the air in front of your phone's camera: hang strings of light between your hands, then pluck them with a fingertip.
It runs in a mobile browser (iPhone Safari, Android Chrome) with nothing to install, and hand tracking stays on the device.

Try it: **https://strings.num2323.com/**

The page text comes in English or Korean (switch at the top right of the start card, or in the strings menu). It starts in your browser's language.

## How to play

There are two states, **playing** and **editing**. While playing, however wildly you strum, the strings and pads stay where they are; the pencil button at the top switches to editing, where strings are hung, moved and removed and pads are arranged. It keeps a two-person jam from wrecking the layout.

| Gesture | What happens |
|---|---|
| (Editing) pinch thumb and index finger on both hands, hold still 0.3 s, pull apart, let go | A string hangs between your hands (it starts when the ring around the pinch fills) |
| Sweep an index (or middle) finger across a string | Pluck it; the faster the sweep, the louder |
| Height of the string | Pitch: higher is higher; a slanted string plays a different note wherever you pluck it |
| (Editing) hold an open palm still for 0.6 s, then turn your hand | The instrument wheel turns; make a fist to confirm |
| (Editing) pinch a string's end (or middle) with one hand, hold 0.2 s, then move it | That end (or the whole string) follows; drop it on the bin at the top to delete it |
| (Pads on) hit a pad at the edge of the screen with a hand or finger | A drum or chord sounds |
| (Wearing a mask) sweep an open palm across your face | Face-changing: the next mask (a pointing hand strumming past is ignored) |
| Swipe with one finger / (editing) touch with two | Pluck / hang a new string by touch |
| (Editing) drag a string's end / press and hold a string, then drag | Move an end / move the whole string by touch (the bin deletes) |
| Rub a cello string with a fingertip | It sounds long, like a bow |

- Eight instruments: harp, gayageum (with its vibrato), kalimba, marimba, glass bell, synth, cello (bowed) and drums (kick, tom, snare, clap and hi-hat by height). Each string keeps the instrument it was hung with, so instruments can be mixed.
- Scales: pentatonic, pyeongjo, gyemyeonjo (Korean modes), major, blues. No string ever plays a note outside the scale.
- Pads: turn them on from the square button at the top right and drum spots appear around the edge of the screen. A fingertip entering one fast hits it (resting a hand inside does not); by touch, tap, or slide across pads to roll them. Each pad plays a kick, snare, hi-hat, tom, clap or crash, or a C, G, Am, F, Dm or Em chord in the chosen instrument. In editing you can drag them, resize them by the corner dot, tap to choose the sound, drop them on the bin, or add more. One person can play the pads around the edge while another plays the strings in the middle (once two or more faces are in view up to four hands are tracked; with one face only two, which keeps it light). Pad layouts go into saves and challenge links too.
- Loop: tap once to record, again to loop it; plucks during playback are overdubbed.
- Cello (bowed): cello strings are not plucked but rubbed; rubbing speed is loudness, and rubbing along a slanted string glides the pitch.
- Play-along songs: only the notes a song needs hang as steps, and the next one lights up. Fourteen public-domain tunes are included: Twinkle Twinkle Little Star, Mary Had a Little Lamb, Hänschen klein, Ode to Joy, Happy Birthday, Jingle Bells, Silent Night, Oh My Darling Clementine, London Bridge, Row Row Row Your Boat, Amazing Grace, When the Saints Go Marching In, Für Elise and the Fifth Symphony.
- Your own songs: type solfège (in Korean, 도레미) into "paste a sheet" in the song menu, or paste a sheet in a common shared format and it is recognised: MML (MapleStory 2 / Mabinogi style, `MML@…`), Genshin Impact keyboard sheets (QWERTYU / ASDFGHJ / ZXCVBNM), Sky: Children of the Light JSON, ABC, RTTTL (ringtones), note names (C4 D#4). Only pitch order is used; tunes wider than two octaves are moved by octaves to fit. Songs are kept in that device's browser only.
- Recording: the camera, the glowing strings and the sound are saved together as a video, with a small `air-strings` wordmark at the bottom. Choose the length (15/30/60/90 s), a 3-second countdown and a 9:16 crop for Shorts and Reels. On a phone, "save video" opens the share sheet so it can go straight to Photos.
- MIDI: the notes played while recording (backing included) are also saved as a Standard MIDI File, one track per instrument, ready for GarageBand and the like.
- Backing: drums and bass at 96 bpm over four bars; the progression turns major or minor with the scale, and the lanes pulse on the kick.
- Flash: a hard strum through two or more strings flashes the stage in that instrument's colour.
- Challenge links: "make a challenge link" in Saves packs the current strings and pads (and song) into one link; whoever opens it starts with the same layout. Everything lives in the URL, no server.
- Demo: "watch the demo first" on the start screen lets virtual hands show stringing, plucking, the instrument wheel, deleting and face-changing in 20 seconds.
- Face cover: from the face button at the top right, choose a mask, mosaic, blur or hide camera, and how big the cover is (small, medium, large). The live view and the recording get the same cover. Masks and mosaic follow face detection (MediaPipe Face Detector); if no frame may ever show the face, use hide camera (strings and hand skeleton only, no camera picture). The choice is remembered.
- Face-changing: wearing a mask, sweep a hand across your face and the next mask wipes in the way your hand moved, with a whoosh and a woodblock clack. Sixteen masks: fox, capybara, shiba, baby hippo, crying cat, pixel shades, potato, a paper bag with googly eyes (they swing as your head moves), skull, alien, four painted opera faces (red, blue, gold, black and white), robot and moon. Every mask bounces on plucks, pad hits and the backing kick, and can be picked straight from the face menu. All are original drawings made in code. By touch, swipe a finger fast across the face or tap the mask row in the menu.
- Saves: name and save the strings, pads, instrument, scale and loop in this browser (localStorage), then load them back. The last state is kept automatically and returns next time.

## Sound and other apps

When you switch apps or turn the screen off, the page lets go of sound and the camera completely, so navigation, music and calls are not blocked (backing and recording stop too). Inside the app, after a minute of silence the audio device rests and wakes with the next note. After coming back, tap the screen once and sound returns.

## Technology

- Camera: `getUserMedia` (https only)
- Face position: [MediaPipe Face Detector](https://ai.google.dev/edge/mediapipe/solutions/vision/face_detector) (BlazeFace short range, about 230 KB). It loads with the camera to count faces (twice a second when no cover is on); with two or more faces, up to four hands are tracked
- 21-point hand tracking: [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) (Apache-2.0, `@mediapipe/tasks-vision` 0.10.35, float16 model), running in the browser with WASM and the GPU, or the CPU where there is no GPU
- Sound: synthesised with Web Audio (Karplus–Strong strings, additive synthesis, FM bell, synth, bowed voice, drums); there are no sample files
- Recording: canvas `captureStream` + Web Audio `MediaStreamDestination` → `MediaRecorder` (H.264 MP4 first, WebM otherwise)
- Drawing: Canvas 2D, a single `index.html` with no build step
- Hand and face tracking run in a Web Worker: each camera frame goes over as a 640 px ImageBitmap (transferred, not copied), and the main thread keeps drawing and playing instead of waiting for the models. Hands come back first, faces after. If the worker cannot start, gets no GPU, or takes more than 70 ms a round trip, tracking moves to the main thread after the first 25 frames. The camera opens at 1280×720, 30 fps.
- Diagnostics: add `?debug` to the address for a line at the bottom showing the tracking path (worker/page, GPU/CPU), hand time, round trip, fps and canvas resolution. `?track=main` or `?track=worker` pins the path.
- Performance: strings at rest and the note lanes are drawn once on a still layer and redrawn only when they change; masks have their own layer. Canvas resolution follows the frame rate, and sparks are drawn in batches by colour. Voices are capped at 24 and a string plucked again damps its last note. Hand tracking always goes first; face detection runs after it.

## Tests

`npm install`, then `npm test`: a headless Chromium fakes touches, hand landmarks and a camera and runs each feature. See [tests/README.md](tests/README.md).

## Running it

The root of `main` is served by GitHub Pages at the domain in `CNAME`, `strings.num2323.com` (a DNS-only Cloudflare CNAME to `jungrok5.github.io`). Visits are counted by Cloudflare Web Analytics, on that domain only (no cookies).
There is no build step: edit `index.html` and push. The icon source is `icon.svg`; the PNGs and the link preview (`og.jpg`) in `icons/` are made from it.
Locally, run `python3 -m http.server` and open `http://localhost:8000` (the camera is allowed on localhost).

## References

The projects below were consulted; the code, drawings and sounds here are all new.

- Starting point: a Facebook video by 윤희성 (Yun Hee-sung) — https://www.facebook.com/share/v/1CJgfM5XYg/ (a demo of hanging strings of light between two hands in front of a webcam and plucking them)

Similar projects looked at along the way:

| Project | What it is | How this one differs |
|---|---|---|
| [Air Harp (playthenote)](https://playthenote.com/instruments/air-harp) | A web harp: pluck glowing strings over the webcam picture | Its strings are fixed and vertical; you only pick how many |
| [Hand Tracking Instrument (Jasper Bernaers)](https://jasperbernaers.com/hand-tracking-instrument/) | A web instrument with 7 modes, 25 voices, a looper and video/MIDI recording | Fixed strings, no masks (the MIDI export idea came from here) |
| [Handel](https://contra.com/p/Pe7bv77r-handel-play-music-in-the-air-with-your-webcam-my-own-product) | A web instrument with theremin, chord pad, air drums and conductor modes | Played by hand position, not strings (the demo mode idea came from here) |
| [gesture.live](https://bedroomproducersblog.com/2026/08/13/gesture-live-browser/) | A web instrument: left hand chords, right hand melody (article) | Chord-focused |
| [Google Body Synth](https://experiments.withgoogle.com/body-synth) | A Google experiment where each body part plays a sound (2018) | Whole body, not hands |
| [Google Semi-Conductor](https://experiments.withgoogle.com/semi-conductor) | Conduct an orchestra with your webcam (2018, now retired) | Conducting |
| [AirHarp](https://en.wikipedia.org/wiki/AirHarp) | An air harp played over a Leap Motion sensor (2012) | Needs a dedicated sensor |
| [BeamZ laser harp](https://www.gadgetguy.com.au/beamz-music-laser-harp-make-a-little-light-music/) | A device played by breaking laser beams | Dedicated hardware |
| [AirBending: MIDI Controller](https://apps.apple.com/app/airbending-midi-controller/id6748079429) | A Mac app turning camera hand gestures into MIDI | Paid Mac app |

What is particular to this repository: strings you hang yourself by pinching with both hands (the height where you pluck is the note), an instrument wheel turned by your hand, a bowed cello, the gayageum and Korean modes, play-along songs with pasted MML / Genshin / Sky sheets, face masks with face-changing by a sweep of the hand, and 9:16 recording for Shorts.
