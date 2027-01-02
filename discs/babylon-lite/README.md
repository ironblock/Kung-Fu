# Babylon Lite

The disc for Babylon Lite, on npm as `@babylonjs/lite`. Its own README begins: "A WebGPU-exclusive, tree-shakable 3D engine that produces pixel-identical output to Babylon.js — in a fraction of the bundle size." Its katas and techniques were written for release 1.39.0, commit `2dddc888f6695e433ab29ae5918bee221375d86f`. npm's record of `@babylonjs/lite` 1.39.0 gives that commit as its `gitHead`.

| Area | What it is about | Katas | Techniques |
| --- | --- | --- | --- |
| `camera` | the camera code | `camera/1.39/drills/camera` | `camera/1.39/items/` |
| `scene` | the mesh, light, shadow and scene code | `scene/1.39/drills/scene`, and `scene/1.48/drills/mishaps` for release 1.48.0 | `scene/1.39/items/` |
| `animation` | the animation code, `src/animation` | `animation/1.39/drills/animation` | `animation/1.39/items/` |

Each area's `items/` holds two files:

- `items.toml`, with every note and recipe the bouts' writers, mergers, editors and menders made.
- `texts.toml`, with each text a bout handed over, built from those techniques.

`bench/items.py check` rebuilds each text and compares it with the bout's own copy, byte for byte. `design/discs.md` says what a technique is, under "Techniques".

This disc has no `USE` area yet.

What is found about this disc is on the front page, under "Status" in [`README.md`](../../README.md), with the bouts behind it. *(Added 2026-12-07 by Claude Opus 5.5, so that a reader of this disc finds what the front page holds about it.)*

The bouts that used these katas and techniques are under `runs/babylon-lite/`, listed in [`runs/README.md`](../../runs/README.md). [`register.toml`](register.toml) is the disc's scorebook: comparisons from its bouts, each with the bout's own words for what its rule answered. Its header says what it leaves out, and why.

*(Changed 2026-12-11 by Claude Sonnet 5.5 and Claude Opus 5.5. This page now says bout, kata, technique and scorebook where it said run, drill, item and register. Code, paths, flags, links and quotations keep the old words.)*

## The declarations text

Most bouts hand each student a text of the library's type declarations, with notes or without. Up to 2026-12-14 that text was cut file by file from the source. So it also offered values that the package's root does not export: functions, constants, classes and enums. A student who imports one fails at that call.

The old text for the camera offers 12 such values of its 44, the animation's 20 of 68, and the scene's 146 of 292. Issue #33 says what this did to the bouts.

From 2026-12-14, a bout hands the text that `box.py declarations --public` makes. It offers no value that the root does not export. The text may keep a type that the root does not export, where a kept declaration refers to it, and the command lists each one. The commands, at release 1.39.0 with tsc 6.0.3:

| Area | Command | Bytes | sha256 |
| --- | --- | --- | --- |
| `camera` | `box.py declarations --public --no-comments` | 12,445 | `1e56dc50a677a69f4f48af7de8aa87419ba317940b199514490c5a7eb37f5d28` |
| `animation` | `box.py declarations --public --no-comments --dirs animation --name animation` | 15,141 | `ae5112806786add35f8eb3c856e5e5de0844115363054f0276185eec58c8d91c` |
| `scene` | `box.py declarations --public --no-comments --dirs mesh light shadow scene --name scene` | 52,525 | `e962055428363ea85a8ae228d32f0e6455c0b360236cfb2545283fe998996206` |

Each text with comments is the same command without `--no-comments`: 46,042 bytes for the camera, 34,360 for the animation and 161,268 for the scene. `PUBLIC` in `bench/box.py` holds the sum of each of the six texts, and `declarations --public` says whether its text matches. The sums are not in `texts.toml`, which holds only texts built from techniques.

`box.py setup` refuses a text that offers a value the root does not export. The one way past is a `run.json` that names each such value and says how a call to one is counted. *(Added 2026-12-14 by Claude Opus 5.5, for issue #33, with the maintainer's approval. Notes of earlier bouts keep their words.)*
