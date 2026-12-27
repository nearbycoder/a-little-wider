"""Package a built site and a dependency-free loopback server for local play."""
from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED, ZIP_STORED

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
OUT = ROOT / ".work" / "packages"
VERSION = json.loads((ROOT / "package.json").read_text())["version"]
BUNDLE = OUT / f"a-little-wider-{VERSION}.zip"

WELCOME = """A LITTLE WIDER
A penny picture by nearbycoder

Walk one prop past the other. Bring the popcorn home.

1. Extract this folder and open a terminal here.
2. With Node.js 22 or later, run the included server.

   node scripts/serve.mjs

3. Open http://127.0.0.1:4317/ in your browser.
   The game is at http://127.0.0.1:4317/play/

Press Ctrl+C in the terminal to stop the server. The browser needs HTTP
to load WebAssembly. Everything needed for the game and trailer is here.
Your records and active trip are local to this browser and address.

On a mouse, use left and right drag. With keys, hold Z or X and use the
arrows. On a touchscreen, drag one of the props or use the round grips.
On a standard gamepad, hold LB or RB and steer with the left stick.

Code is MIT licensed. See LICENSE, ASSETS.md and NOTICES.md for credits
and terms for the game, artwork, audio, embedded runtime and fonts.
Full source at https://github.com/nearbycoder/a-little-wider
"""


def put(archive: ZipFile, name: str, data: bytes) -> None:
    # Fixed metadata and sorted paths keep separate checkouts reproducible.
    info = ZipInfo("a-little-wider/" + name, (2026, 12, 27, 0, 0, 0))
    info.create_system = 3
    info.external_attr = 0o100644 << 16
    binary = name.endswith((".mp3", ".mp4", ".webp", ".jpg", ".woff2"))
    archive.writestr(info, data, ZIP_STORED if binary else ZIP_DEFLATED)


def main() -> None:
    if not (DIST / "play" / "wider.wasm").is_file():
        raise SystemExit("Build the site first with npm run build.")
    OUT.mkdir(exist_ok=True, parents=True)
    with ZipFile(BUNDLE, "w") as archive:
        put(archive, "PLAY.txt", WELCOME.encode())
        put(archive, "scripts/serve.mjs", (ROOT / "scripts" / "serve.mjs").read_bytes())
        for file in sorted(DIST.rglob("*")):
            if file.is_symlink():
                raise ValueError(f"Unexpected link in distribution: {file.name}")
            if file.is_file():
                put(archive, file.relative_to(DIST).as_posix(), file.read_bytes())
    checksum = sha256(BUNDLE.read_bytes()).hexdigest()
    BUNDLE.with_suffix(".zip.sha256").write_text(f"{checksum}  {BUNDLE.name}\n")
    print(checksum, BUNDLE.name)


if __name__ == "__main__":
    main()
