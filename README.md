# Hangman for BUSY Bar

A 2-player local Hangman game built specifically for the BUSY Bar hardware, featuring secret word entry on the back monochrome OLED display and animated letter guessing with custom pixel-art gallows on the front RGB LED display.

---

## Description

**Hangman** brings the classic paper-and-pencil word game to your desk display.

* **Player 1 (Setter)** uses the scroll wheel and back OLED screen (160×80 px) to pick or type a secret word using an interactive alphabet grid, `[SPC]` space bar, and `[DONE]` confirmation button.
* **Player 2 (Guesser)** looks at the front RGB LED screen (72×16 px) to guess letters one by one using the wheel. Correct guesses reveal hidden letters, while wrong guesses progressively build a custom 10-strike gallows animation.
---

## Screenshots

### Front Display (72×16 RGB LED)
<p align="left">
    <img src="screenshots/front-1.png" width="432" alt="Front Display 1" />
    <img src="screenshots/front-2.png" width="432" alt="Front Display 2" />
    <img src="screenshots/front-3.png" width="432" alt="Front Display 3" />
</p> 

### Back Display (160×80 OLED) 
<p align="left"> 
    <img src="screenshots/back-1.png" width="480" alt="Back Display 1" />
    <img src="screenshots/back-2.png" width="480" alt="Back Display 2" />
</p>
---

## Features

* **Two-Player Asymmetric Controls**: Player 1 sets the secret word privately on the back display, while Player 2 guesses on the front display without seeing unrevealed letters.
* **Pixel-Art Gallows & Stick Figure**: Custom 16×16 XPM2 bitmap renderer that builds the gallows piece-by-piece across 10 strikes. On the 10th strike, the figure turns bright red.
* **Smart Word Rendering & Scrolling Marquee**: Short words appear in clean discrete letter slots. Secret words longer than 54 pixels automatically transition to a smooth, color-coded scrolling marquee.
* **Dynamic Health & Warning States**: Shows real-time remaining strikes (`LIVES: X` or `"LAST LIFE"`) with color-coded indicators (Green-->Amber-->Red).
* **Session Score Tracker**: Keeps track of total wins and losses across rounds until the app is exited.

## Getting started

```sh
npm install
npm run build         # build the app into dist/app.n-gineer.hangman.tgz
npm run app:install   # install it on the BUSY Bar connected over USB
npm run app:run       # launch the installed app
```

The app's id is `app.n-gineer.hangman`, set in `src/appmeta/manifest.json`. An id is `<namespace>.<app>`, at most 32 characters, made of Latin letters, digits, underscores, dashes, and dots, and not starting with a dot. If yours still says `app.example`, change it to your own namespace before publishing.

## Settings

You can set a fallback secret word in the BUSY Bar app settings. If Player 1 presses `[DONE]` without entering a custom word, the app defaults to this word:

| Setting        | Type | Default             | Description                                                                            |
| -------------- | ---- | ------------------- | -------------------------------------------------------------------------------------- |
| `default_word` | Text | `NOT NOW I AM BUSY` | Fallback secret word used when starting a round with no custom text entered. |

## Layout

`src/` is the app — everything in it is yours to edit.

* `src/main.ts`: Main display rendering, event handling, and layout management.
* `src/game.ts`: Pure state engine for word validation, cursor tracking, and strike calculations.
* `src/gallows.ts`: 16×16 pixel-art XPM2 gallows bitmap generator

The entry point is `src/main.ts` (or `src/main.js`). The name is fixed: the build turns it into `scripts/main.js`, the file the BUSY Bar starts. Any imported modules are emitted as separate files alongside it in `scripts/`, unless `npm run build -- --bundle` inlines them.

`src/main.ts` is run from top to bottom, not imported: it starts the app by calling `main()` at the end and must not export anything. Imported modules can use standard exports.

```
my-app/
├── src/                          the app
│   ├── main.ts                   the entry point: function main(), called at the end
│   ├── appmeta/
│   │   ├── manifest.json         id, name, version, api_version
│   │   ├── settings.json         the settings screen — optional
│   │   ├── icon_front_8x8.png    front icon, 8×8 color — optional
│   │   └── icon_back_11x11.png   back icon, 11×11 grayscale — optional
│   ├── images/
│   ├── animations/
│   └── sounds/
├── shared/                       app-level helpers, imported as @shared/*
```

Both icons are optional; without them a default is used.

## Resources

Anything in `src/` that isn't a source file is copied into the package, sorted by what the BUSY Bar can read:

| Extension | Destination |
| --- | --- |
| `.png` `.image` | `images/` |
| `.anim` | `animations/` |
| `.snd` | `sounds/` |
| anything else | `resources/` |

A file in `src/images`, `src/animations` or `src/sounds` keeps its folder as long as the BUSY Bar reads its format.

`images/`, `animations/` and `sounds/` hold only those formats. An image, animation or sound in another format — `.jpg`, `.gif`, `.svg`, `.wav`, `.mp3` and the like — goes to `resources/`, and the build warns that the device cannot read it.

Everything the app draws goes through the layout helpers in `@busy-app/busy-lib`: build a tree out of `row` / `column` / `stack`, hand it to `render()`, and send the result with `device.DisplayDraw()`. The screen is 72×16 pixels.

## Input

`listen("input", handler)` delivers the device keys: `ok`, `start` and `back` with a `press` / `release` / `short` / `long` / `repeat` action, and `encoder` with a `delta` of `1` or `-1`. It returns an unbind function.

Use `short` as the default action for a button press: it fires once, after a normal press and release. `press` fires immediately on key down and is followed by `short`, so handling `press` as a tap can react twice. Use `long` and `repeat` for hold gestures.

## Commands

| Command | Description |
| --- | --- |
| `npm run build` | empties `dist/` and builds the package into `dist/app.n-gineer.hangman.tgz` |
| `npm run build -- --emit dir` | leaves the `app.n-gineer.hangman/` folder instead of the `.tgz` |
| `npm run build -- --emit both` | leaves the folder and the `.tgz` |
| `npm run build -- --out <path>` | builds into `<path>` instead, replacing only this app's package there |
| `npm run build -- --tgz-name <name>` | names the `.tgz`, e.g. `"{id}-{version}.tgz"` |
| `npm run build -- --no-minify` | readable output, for debugging |
| `npm run build -- --bundle` | inlines every module into one `main.js` |
| `npm run build -- --addr <host>` | sets the BUSY Bar address the app connects to, `localhost` by default |
| `npm run typecheck` | type-checks the app |
| `npm run app:install` | installs `dist/app.n-gineer.hangman.tgz` on the BUSY Bar; build it first with `npm run build` |
| `npm run app:uninstall` | removes the app from the BUSY Bar, keeping its settings |
| `npm run app:run` | launches the installed app |
| `npm run app:stop` | quits the running app |

The four `app:` commands talk to the BUSY Bar connected over USB. For a device connected over Wi-Fi, pass `--addr <host>` with its network IP address or hostname, and `--password <password>` if password protection is enabled:

```sh
npm run app:install -- --addr <host>
npm run app:install -- --addr <host> --password <password>
```

## Build output

The package folder is named after the app id:

```
dist/
└── app.n-gineer.hangman/
    ├── appmeta/manifest.json
    ├── scripts/main.js
    └── images/ animations/ sounds/ resources/
```

By default the build packs that folder into `dist/app.n-gineer.hangman.tgz`, with the folder itself at the root of the archive, and removes the folder; `--emit dir` keeps only the folder, `--emit both` keeps both. `--tgz-name` gives the archive another name; `{id}` and `{version}` in it are replaced with the manifest values.

## Releasing

Pushing a git tag matching the manifest `version` (e.g. `0.1.0`) builds the app and attaches `app.n-gineer.hangman-<version>.tgz` to a GitHub release. The release notes open with the app's name, id, version and API version. The release fails when the tag differs from the manifest `version`.

## Manifest

`src/appmeta/manifest.json` carries the app's identity and a couple of knobs (see the [apps documentation](https://github.com/busy-app/busybar-firmware/blob/dev/documentation/JavaScript%20Applications.dox.md)):

| Field | Description |
| --- | --- |
| `format_version` | manifest format, `1` — required |
| `id` | up to 32 characters — required |
| `name` | display name — required |
| `version` | semver, e.g. `1.0.0` — required |
| `api_version` | minimum BUSY Bar HTTP API version the app needs, e.g. `27.12.0` — required |
| `description`, `author` | free form, default `""` |
| `heap_size_kib` | memory for the app heap, 1–512, default 128 |
| `debug` | when true, shown only in developer mode, default false |

Raise `heap_size_kib` if the app runs out of memory.

## Node version

The app builds on Node 24 — the version in `.nvmrc` and the range `engines` allows. Node 26 breaks the build and is excluded. With `fnm` or `nvm` installed, `fnm use` / `nvm use` picks the right one up from `.nvmrc`.

## Settings

To give the app a settings screen, add `src/appmeta/settings.json` describing the fields, then read the stored values:

```ts
import { loadValues } from "@shared/settings";

const values = await loadValues();
```

`loadValues()` returns `null` when nothing is stored yet — use the defaults.
