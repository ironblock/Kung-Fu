# Babylon Lite

The disc for Babylon Lite, on npm as `@babylonjs/lite`. Its own README begins: "A WebGPU-exclusive, tree-shakable 3D engine that produces pixel-identical output to Babylon.js — in a fraction of the bundle size." Its drills and items were written for release 1.39.0, commit `2dddc888f6695e433ab29ae5918bee221375d86f`. npm's record of `@babylonjs/lite` 1.39.0 gives that commit as its `gitHead`.

| Area | What it is about | Drills | Items |
| --- | --- | --- | --- |
| `camera` | the camera code | `camera/1.39/drills/camera` | `camera/1.39/items/` |
| `scene` | the mesh, light, shadow and scene code | `scene/1.39/drills/scene` | `scene/1.39/items/` |
| `animation` | the animation code, `src/animation` | `animation/1.39/drills/animation` | `animation/1.39/items/` |

Each area's `items/` holds two files:

- `items.toml`, with every note and recipe the runs' writers, mergers, editors and menders made.
- `texts.toml`, with each text a run handed over, built from those items.

`bench/items.py check` rebuilds each text and compares it with the run's own copy, byte for byte. `design/discs.md` says what an item is, under "Items".

This disc has no `USE` area yet.

What is found about this disc is on the front page, under "Status" in [`README.md`](../../README.md), with the runs behind it. *(Added 2026-12-07 by Claude Opus 5.5, so that a reader of this disc finds what the front page holds about it.)*

The runs that used these drills and items are under `runs/babylon-lite/`, listed in [`runs/README.md`](../../runs/README.md). [`register.toml`](register.toml) is the disc's register: comparisons from its runs, each with the run's own words for what its rule answered. Its header says what it leaves out, and why.
