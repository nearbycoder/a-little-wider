# A Little Wider

[![A knight in a dental chair reaches for a kernel of popcorn between a dragon’s teeth.](media/cover.jpg)](https://nearbycoder.github.io/a-little-wider/play/)

**[Play in your browser](https://nearbycoder.github.io/a-little-wider/play/)** · [House call and field guide](https://nearbycoder.github.io/a-little-wider/) · [46-second trailer](https://nearbycoder.github.io/a-little-wider/media/trailer-720.mp4) · [1080p download](https://nearbycoder.github.io/a-little-wider/media/trailer.mp4) · [English captions](media/trailer.vtt) · [Gallery](https://nearbycoder.github.io/a-little-wider/#gallery)

Every Saturday, Nell falls asleep on the roof of the Palace cinema. Tonight there's popcorn stuck behind her last molar. For a penny, the machine at her lip dispenses Sir Clove, a knight with two spring props, a dental chair and a very long fork.

Walk the props over the gold bridge and hook the kernel. Then come all the way back with a heavy basket. **She bites on the way out.**

A single-player physics game by [nearbycoder](https://github.com/nearbycoder). No install, account, purchases or network services are needed to play a locally hosted copy. The pennies are fictional.

## Your first house call

1. Move the red prop past the teal one. Keep it upright and release when the preview reads **SAFE** or **LOCK**. Now pass red with teal. The colors and numerals stay with their handles.
2. Watch the feather, the breath meter and the rubber feet. **SLIP** means a squeeze could dislodge the prop. A curl gives you time to move the other foot. **GAP** won't support the chair.
3. At the missing tooth, use the little silver peg. For a shortcut, wait for an inhale, tuck both props and pull across. Release over the far groove. If the jaws start closing, tilt hard into a notch and look for **JAM**.
4. Touch the popcorn with the fork, then head left. Let the heavy basket swing ahead. Even the second incisor feels different on the way back. Get the chair past the flag with a foot planted.

A bite costs the whole trip. The next knight rolls in automatically. Try for **Steady hands** by making it both ways with at least one prop planted at all times. The projectionist also keeps records for fast trips, few placements and last-second jams.

| Input | Grip red I / teal II | Move and tilt | Menus and retry |
| --- | --- | --- | --- |
| Mouse | Left / right button on the playfield. Shift + left also grips teal. | Drag sideways to pass. Drag up or down to lean. | Click the buttons. Click the X-ray for the next knight. |
| Keyboard | Hold Z / X or Q / E. | Arrows or WASD. Left and right move, up and down tilt. | Arrows, Enter, Escape or P to pause, H for help, M for mute, R on the X-ray. |
| Touch or pen | Drag a prop or the matching round grip. | Drag a post directly. Slide off the center of a grip to steer continuously. Move vertically to lean. | Tap the controls. Two fingers tuck both. |
| Standard gamepad | LB / RB or the two triggers. | Left stick or D-pad. | A selects or retries, B goes back, Start pauses, Y opens help, Select mutes. |

Release a grip to set its pads. A brief double grip tucks both. The clock starts when you pick up a prop.

The game saves the active trip, house records and options in this browser. Resuming a mid-drag save waits for a new grip. With storage blocked, records last for the visit. The game pauses on focus loss during a trip. Captions default to on, motion follows the device preference until customized, and the settings panel has separate music, voice and effects levels. Some browsers require a click, tap or keypress before they let a gamepad session play audio.

## Run a copy

The [release ZIP](https://github.com/nearbycoder/a-little-wider/releases/latest) includes the site, game, captioned movie player, licenses and a small local server. Extract it, open a terminal in the extracted folder and run `node scripts/serve.mjs`.

For the source checkout, use Node.js 22 or later. From the project root, run `npm start` and open [the local site](http://127.0.0.1:4317/) or [the player](http://127.0.0.1:4317/play/). Set `PORT` to choose another port. The server listens on loopback. Use HTTP because the game loads modules and Wasm with browser requests.

The checked-in build includes the compiled game and all runtime assets. The website has no runtime dependency on a CDN or a package manager.

## Build from Blood

Install the **v0.0.24** toolchain from [Blood](https://blood-lang.org/) with its accompanying standard library. The [compiler wrapper](scripts/blood) expects `~/.blood/toolchains/v0.0.24/blood` or an absolute `BLOOD_BIN` path to that version. It keeps the compiler database and cache separate for each checkout. The build scripts use Bash and standard Unix utilities.

```sh
npm ci
npm run check
```

This checks and lints Blood, recompiles [wider.wasm](play/wider.wasm) and its [host layout](play/layout.js), builds the static site in `dist/` and runs the native, Wasm and media tests. For a quick iteration use `npm run compile`. For a fresh distributable directory use `npm run build`. To produce the same self-hostable ZIP and SHA-256 file, run `npm run bundle` with Python 3.10 or later. The package is written to `.work/packages/`. The checked-in root also works directly with GitHub Pages. Keep the directory structure and serve `.wasm` as `application/wasm` and `.vtt` as `text/vtt`.

### Inside the chair

- [Course](simulation/src/course.blood) describes 24 lower and 22 upper working faces. The renderer samples the same curves that carry the chair.
- [Contact](simulation/src/contact.blood) predicts footing, seats the springs and calculates rubber curl, slip and notch catches.
- [Game](simulation/src/game.blood) advances the jaw, prop reach, momentum, basket pendulum, return bite, clock and result at 120 Hz. This is the simulation that runs in the browser.
- [The host](play/simulation.js) reads Blood's exported records. [The renderer](play/world.js) adds the painted chamber, enamel, condensation, rig and knight. [The projectionist](play/sound.js) reacts to the physical state and remembers which lines you've already heard.
- [The field guide](lesson.js) runs another copy of the same Wasm. Its loaded example actually retrieves the popcorn and returns to the starting teeth.

See [production notes](docs/production.md) for the camera, sound mix and trailer rebuild, [art direction](docs/art-direction.md) for the source paintings, and [testing](docs/testing.md) for input replays, layout checks and public release verification.

## Test in a browser

```sh
npx playwright install chromium
QA_ROOT=dist npm run qa
```

For the cross-browser suite, install Firefox and WebKit through Playwright too, including the host libraries and codecs needed for MP4 playback. Run `QA_BROWSERS=chromium,firefox,webkit QA_ROOT=dist npm run qa`. The suite tests browser input, emulated touch, the standard Gamepad API, complete trips through Blood, save recovery, captions, trailer playback and automated accessibility checks.

## Credits and licenses

**A Little Wider** is a penny picture by nearbycoder. Nell and the projectionist are fictional performances. The source paintings were created with OpenAI ImageGen. Original music, voices and sound effects were generated with OpenAI Sound and edited for this game. The knight, props, tooth layers, interfaces and effects are drawn in code. Fraunces and Nunito Sans are bundled for local use.

[MIT license for code](LICENSE) · [CC BY 4.0 grant for original assets](ASSETS.md) · [Third-party notices](NOTICES.md)
