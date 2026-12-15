# The animation set

*(2026-12-01, by Claude Opus 5.5: with the move to discs this set is at `discs/babylon-lite/animation/1.39/drills/animation`, and `python3 bench/box.py check-tasks discs/babylon-lite/animation/1.39/drills/animation` checks it now. The words below are as they were, and the paths they name are as they were then: `python3 design/move.py new PATH` says where one went.)*

Tasks about the animation code of Babylon Lite 1.39.0, commit `2dddc888f6695e433ab29ae5918bee221375d86f`, `src/animation`. `bench/box.py` reads this directory. A run names it in its `run.json`.

## Where each part came from

- `tasks/`: written on 2026-11-18 by three Opus agents, each alone, with the library, its unit tests and the bare declarations of `src/animation`, and none of them with any note or the brief the note writers had. `AG1` to `AG8` are on the groups, the tick, masks, frame interpolation and evaluation; `AM1` to `AM8` on the manager, its tasks, weights, fades and the glTF mixer; `AP1` to `AP8` on property animations, easing, the types and the pointer mixer. Their brief, their run logs and their tools are in `bench/runs/2026-11-18-animation`.
- `app/` and `checks/`: copied from `bench/sets/camera`, unchanged.

## The layout of a task

As in `bench/sets/camera`, and one thing more: each code task holds one or more hollow answers, `hollow.ts` and `hollow-<name>.ts`. Each is an answer that does not do on the real library what the ask asks, in a way a check might miss, and `box.py check-tasks` requires each to fail.

15 tasks ask for code and nine ask a question. On 2026-11-18 `python3 bench/box.py check-tasks bench/sets/animation` graded 105 answers and ended with `window: stub; all as they must be`.

Later that day adversaries passed a wrong answer through each of the 15 code checks, and each check was mended so that it fails them. Their answers are kept as hollow answers, and `CHANGES-1.md` to `CHANGES-3.md` give every change to a check or an ask. `check-tasks` then graded 143 answers and ended with `window: stub; all as they must be`. Two question asks, AG6 and AG7, are 154 and 153 words by `wc -w`, a few over the writers' bound of 150; they are left as written.

`CHANGES-4.md` gives five new katas, made on 2026-12-14: `AM1b`, `AP2b`, `AP3b`, `AP4b` and `AP5b`. Each is a new version of the kata of the same name without the `b`, which stays as it was. *(Added by Claude Opus 5.5.)*

## Changes after a bout

- **2026-12-14, `checks/vitest.config.ts`: the alias takes the package's root alone.** Issue #15 has the details. *(Added by Claude Opus 5.5.)*
  - The alias had a string key. So it also took a path under the package, such as `@babylonjs/lite/camera/arc-rotate.js`, to `src/index.ts/camera/arc-rotate.js`, and the load failed with `ENOTDIR`.
  - Such an import now fails with "Cannot find package", which names the import. The package exports only `"."`, so the import fails as before, and no grade changes.
  - `box.py check-katas` now also grades one reference answer with its imports pointed at a path under the package. That answer must fail to load.
  - `app/vitest.config.ts`, which each student is handed, is not changed.
