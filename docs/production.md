# Making the house call

## Feet first

The first three tooth pairs are a controlled experiment. The player starts at 68 and 230 world units. The second lower face has a shallow rake and a little butter. Take away the red support and the teal foot can sit through an entire exhale. Bring the kernel back to the very same place and watch its rubber edge climb. A small warning ring fills, the rubber squeals and then the foot slides out. The other two incisors give you somewhere to go.

Try it in [the field guide](https://nearbycoder.github.io/a-little-wider/#controls). Both versions play the same input at the same point in the breath. They use [the real simulation](../simulation/src/) in a second WebAssembly instance.

The five sections have different jobs. The incisors teach crossing. The milk teeth introduce gaps and locks. The gold bridge lets you choose between the silver peg and a swing. The needle’s eye staggers the upper and lower faces. The last molar sends you back over all of them with a new center of mass.

### Changing a tooth

Edit the two arrays in [course.blood](../simulation/src/course.blood). Each row is ordered from the lip into the mouth. Keep a positive width and leave an actual gap between adjacent faces. Depth points away from the center of the mouth. A positive rise increases the depth from left to right. Finish 0 is enamel, 1 porcelain, 2 gold, 3 silver and 4 wet enamel. An optional inset is the world coordinate of the notch.

Run `npm run compile`, then `npm start`. The renderer samples `aw_face` across each tooth. The camera, the hand's previews and the physics now see the new course. Keep the no-double-release challenge possible in both directions. [The ordinary route](../play/walk.js) and the [two-flight route](../tests/trip.mjs) are input performances for this course. If the geometry changes, record new landings and run the tests before replacing the gallery or trailer.

### Host boundary

Blood exports `aw_init`, `aw_step`, `aw_size`, `aw_count`, `aw_tooth` and `aw_face`. A step takes the state address, a two-bit held mask and the horizontal displacement and lean of each hand. The host supplies relative movement each tick. Each 1/120-second step updates the two pads and the whole chair. The only persistent game data is a small, fixed-layout record. Separate host data holds settings, the history of projectionist lines and house records.

The [build script](../scripts/compile.mjs) derives the JavaScript field names from the nested Blood records and checks the byte count against the compiled export. If a change would make old saves incompatible, increment the key version in [storage.js](../play/storage.js) or add migration code.

## Light and motion

Seven painted plates establish the Saturday-night palette. The [art notes](art-direction.md) include references to the source PNGs and the production prompts. WebP copies keep the game light. Each tooth is painted from its own profile into an offscreen surface. Moving highlights, crown reflections, gum shadows and hanging droplets are drawn in layers over it. The jaw opening changes with the breath, load and loss of support.

The knight, chair and posts are drawn from paths. The plume gets ahead of the jaw. Eye lights, blinking, a bead of sweat, the changing visor, hat tilt, rig angles, spring lengths, gloves and boots respond to the ride. The X-ray has a special plate for a knight who raised his thumb too soon. The ending uses the player's penny count and an animated projection.

[Lettering](../scripts/lettering.py) uses the bundled Fraunces outlines. The checked-in SVG is ready to use. To regenerate it in an isolated Python environment, install `fonttools[woff]==4.69.1`, `brotli==1.2.0` and `skia-pathops==0.9.2`, then run `python3 scripts/lettering.py`.

## The sound booth

The two fictional roles were auditioned with OpenAI Sound. The projectionist is an old hand with a quiet, dry delivery. Nell has a warm, sleepy voice of her own. The projectionist also narrates the trailer. No real person was the vocal reference. Original Sound recordings supply the dialogue, four score cues and all effects.

| Source | Contents |
| --- | --- |
| [Game dialogue](../audio/voice/) | 39 edited lines with [captions and durations](../play/lines.js) |
| [Game score](../audio/music/) | Sleep, Rush and Credits |
| [Effects](../audio/fx/) | 16 clips, including breath, rubber, coin, projector, bite and X-ray |
| [Trailer narration](../media/voice/) | 12 edited lines |
| [Marquee](../media/marquee.mp3) | Original trailer score |

The game mixes three volume buses, ducks the score under dialogue and leaves room before a master compressor. The captions follow the same cue decisions with sound off. The [voice cut list](../scripts/voice-cuts.json), [score and effect cuts](../scripts/score-cuts.json) and [source editing script](../scripts/edit-audio.mjs) document how the takes were edited. The public MP3s are the inputs to the game and the trailer. The project excludes raw sessions, alternate takes and generation data.

## Record the trailer

Use `npm ci`, install Chromium with `npx playwright install chromium`, and install FFmpeg with libx264, AAC and loudnorm support. Run these from the project root after compiling the game.

```sh
npm run stills
npm run trailer
npm run levels
```

The first two commands replace the edited images and film in [media](../media/). The [edit list](../scripts/reel.js) runs input streams from the lip and keeps snapshots of the resulting Blood state. [The capture script](../scripts/record.mjs) renders these using the shipping painter and X-ray sequence. The cut includes successful crossings, a missed catch, a second coin, extraction and a very late defeat. Framing, speed, title cards and the sound mix are edited for the trailer.

The [mix script](../scripts/mix.mjs) lays the public stems against the cuts at 48 kHz. Score automation, a short spatial pan on effects, a final limiter and a decode check keep the voice audible over the brass. The 46-second fast-start [master](../media/trailer.mp4) carries H.264 at 1920 × 1080 and 30 fps, plus stereo AAC. The website plays the [smaller stream](../media/trailer-720.mp4) at 1280 × 720. It keeps the exact AAC track and uses one-second keyframe intervals for seeking. Run `npm run stream` to regenerate it from the master without recapturing gameplay. The recorder reports a digest of the input frames and uses a single encoder thread to make local rebuilds repeatable. Browser and codec versions can affect the encoded bytes.

The website uses a single external [English WebVTT track](../media/trailer.vtt). For an offline player that requires a subtitle track inside the file, make a separate copy.

```sh
ffmpeg -i media/trailer.mp4 -i media/trailer.vtt \\
  -map 0:v:0 -map 0:a:0 -map 1:0 -c:v copy -c:a copy -c:s mov_text \\
  -metadata:s:s:0 language=eng -movflags +faststart wider-offline.mp4
```

For a web embed, use `media/trailer-720.mp4` and keep the MP4 and VTT separate. Duplicated English tracks can prevent captions from appearing on WebKit. Use a video element with `crossorigin="anonymous"` before loading a cross-origin track.
