# Notices

## Fonts

The browser uses locally hosted Latin variable subsets from the Fontsource packages @fontsource-variable/fraunces and @fontsource-variable/nunito-sans, both version 6.0.1. The title uses arranged and curved Fraunces letter outlines.

- Fraunces, copyright 2018 The Fraunces Project Authors. [SIL Open Font License 1.1](fonts/fraunces-OFL.txt).
- Nunito Sans, copyright 2016 The Nunito Sans Project Authors. [SIL Open Font License 1.1](fonts/nunito-sans-OFL.txt).

## Runtime

[Blood](https://blood-lang.org/) v0.0.28, copyright 2026 Anomaly. The build links a small part of the Blood runtime into WebAssembly. See the [upstream MIT License](docs/licenses/blood-MIT.txt).

## Production tools

Build and test dependencies are development tools. The site runs directly in the browser with the checked-in JavaScript, CSS, WebAssembly and assets. The production scripts use Playwright for browser tests and frame capture, axe-core for accessibility checks, Prettier for source formatting, FontTools and Skia PathOps for lettering, and FFmpeg for audio editing and trailer encoding. No browser, codec executable or generator model is bundled in the release.

The painted plates were created with OpenAI ImageGen. The music, effects and both fictional performances were created with OpenAI Sound. The original game assets have a [separate grant](ASSETS.md).
