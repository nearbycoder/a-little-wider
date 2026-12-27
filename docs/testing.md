# How to test a house call

## Rebuild and simulate

Run `npm ci` and `npm run check` from the root with the version in [.blood-version](../.blood-version). This uses a separate compiler store for the checkout. Blood can cache passing tests between runs.

The [native tests](../simulation/src/game_tests.blood) exercise the first three tooth pairs, a loaded exhale, a tilted rescue, the peg, the clock and the reach limit. The [resolution tests](../tests/resolution.test.mjs) check that occasional stalls leave the image sharp and slower displays can recover. The [Wasm tests](../tests/simulation.test.mjs) run the web module directly. They also test the same grip with both loads, loss and retry, saves at different points in the journey, narration and equal outcomes when ticks are grouped into 30, 60 or 120 frames per second. [Media tests](../tests/media.test.mjs) inspect the actual MP4 tracks, frame count, external cue sheet and published audio inventory.

The input streams press, move and release the two hands through the regular 120 Hz step function. A [timing test](../tests/timing.test.mjs) also plays 24 matched pairs with different aim tolerances, grip durations and breath phases. It measures how mistakes affect a known route. Human players choose their own routes and may fare very differently.

| Performance | Expected result |
| --- | --- |
| [Ordinary trip](../play/walk.js) | All five sections out and back in 55 placements. At least one prop planted throughout. 57.475 seconds. |
| [Express](../tests/trip.mjs) | Two flights across the missing tooth and two catches. 49 placements in 40.433 seconds. |
| [Curtain](../tests/trip.mjs) | Reach the lip with the kernel, let the wet foot slip and lose the remaining support. The thumb stays up in the X-ray. |
| [Blunder](../tests/trip.mjs) | Launch too late at the bridge. The next penny starts at the lip. |

## Exercise a browser

```sh
npx playwright install chromium firefox webkit
QA_ROOT=dist QA_BROWSERS=chromium,firefox,webkit npm run qa
```

This needs Playwright's system dependencies and working H.264 and AAC support in the selected browsers. On Linux, WebKit in particular needs compatible GStreamer codecs. To use a compatible custom build set `CHROMIUM_PATH`, `FIREFOX_PATH` or `WEBKIT_PATH` to its executable. The default suite uses Chromium. Add `QA_CAPTURE=.work/shots` to write frames for visual inspection.

| Test | Scope |
| --- | --- |
| [Screens](../tests/screens.mjs) | Chromium touch layout checks for the title, a saved trip and the first pair of props at 13 viewport sizes. Includes a simulated landscape display cutout. |
| [Session](../tests/session.mjs) | Pause mid-drag, reload, failed Wasm download, delayed retry and gamepad recovery after a failed JavaScript download, storage blocked in a cross-origin frame, orientation change, automatic retry, mouse flick, keyboard wedge, settings and controller menus. Chromium also exercises direct finger dragging and interrupted touch. |
| [Browser](../tests/browser.mjs) | Lose, retry, travel to the kernel and back, play or skip the ending, check records, start another trip and pause. Uses keyboard and mouse events and a simulated standard Gamepad API on all three engines. Chromium additionally supplies multi-contact touch events. |
| [Website](../tests/site.mjs) | Desktop and portrait navigation, voice sample, movie playback, seeking, captions, load demonstration, equipment drawer, gallery, credits and player links. Chromium also runs axe-core on the website, title, live game and settings. |
| [Slow field guide](../tests/lesson.mjs) | Hold the first JavaScript and Wasm downloads open and switch loads. Test the last choice, pause and replay on two small phones with storage blocked. |
| [Touchscreen trailer](../tests/stream.mjs) | Cold 720p playback and seeking in a landscape viewport with reduced motion and blocked storage. Chromium also limits transfer to 512 KiB/s and adds 90 ms latency. |
| [Embedded trailer](../tests/embed.mjs) | Cross-origin reader with a single English track. Check active captions after seeking and sample the decoded picture. |
| [Browser mix](../tests/audio.mjs) | Sample the outgoing Web Audio graph in Chromium, check silence on mute and listen for signal without clipping during a full-volume bite and restart. No microphone access. |

[The harness](../tests/harness.mjs) owns the test clock and observes the exported state in the running page. The full browser journeys use the ordinary input handlers. There is no special level-selection or invulnerability feature in the game.

These are software tests. Browser touch events and the simulated standard controller cannot establish the behavior of every phone, physical pad, OS gesture or autoplay policy. Automated accessibility scans cover selected states. This is a visual game and requires judging moving landing positions.

## Check a deployment

After building, run the following commands to verify the public files and then play them in clean browser contexts. Set `LIVE` to another site root with a trailing slash to test a staging copy.

```sh
npm run verify
LIVE=https://nearbycoder.github.io/a-little-wider/ QA_BROWSERS=chromium,firefox,webkit npm run qa
npm run levels
```

The [release check](../scripts/verify-release.mjs) uses unauthenticated GETs, compares the served bytes with the local distribution, checks media CORS and types, requests the last 4 KiB of each movie by byte range, and plays the downloaded Wasm through both winning routes. The hidden Pages configuration marker is excluded. To embed the game, allow `gamepad` and `fullscreen` on the frame and allow it to receive pointer and keyboard focus.

[The level check](../scripts/levels.mjs) requires FFmpeg. It measures the decoded release files, including overshoot from lossy encoding. At release the loudest game voice was −2.85 dBTP. The trailer was −16.15 LUFS integrated and −4.19 dBTP. Repeat the measurements after any changes to the mix.

## Inspect a frame

With `npm start` running, [the local inspection page](http://127.0.0.1:4317/tests/stage.html) draws the chair from the reference trip. In its console `draw(1511, 390, 844)` renders a portrait view at simulation tick 1511. Stepping backwards resets the module and replays the inputs. This page and the trailer studio are development tools outside the built distribution.
