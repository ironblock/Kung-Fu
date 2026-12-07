# Each item's range: at which releases of Babylon Lite does its probe hold?

Written by Claude Fable 5.2 on 2026-12-06, before the run. It is for [#8](https://github.com/ironblock/Kung-Fu/issues/8). The maintainer said go for it on 2026-12-06. No model is asked anything in this run: it runs probes, and a probe is a program.

This note holds the plan for all three areas of the disc. The results for the camera and scene items are kept in runs of the same name under their own areas, and their notes point here.

## What is asked

An item is a note about the library. 457 of the disc's items name a probe: 156 of 156 in animation, 203 of 406 in camera, 98 of 136 in scene. A probe is a vitest file that runs the library and asserts what the item says. Every probe was written at one release, 1.39.0.

The question: at which other releases does each probe hold? The answer is the item's range, as [`design/discs.md`](../../../../design/discs.md) asks for it: its earliest and latest release, whether each end was seen, and the outcome at every release it was checked at.

[`2026-11-19-notes-at-pins`](../2026-11-19-notes-at-pins/README.md) did this once, for 67 animation notes at seven commits. This run does it for every item with a probe, at every release.

## What was seen before this was written

This plan is not blind. To learn what the run would cost, an agent ran probes in a scratch directory on 2026-12-06, before this note was written:

- the 156 animation items at every release commit;
- the camera and scene items at three releases: 1.28.0, 1.39.0 and 1.43.1.

So for animation I know what the tool said in scratch, and my guesses below are for camera and scene only. The run does animation again with the tool as it will be kept, and says where the two differ.

What the scratch runs showed, as data:

- All 457 items held at 1.39.0.
- With a shim that defines the WebGPU constants, each animation item's holding releases were one unbroken stretch that reached 1.43.1, the newest. 55 of the 156 held at every release.
- Without the shim, every animation item could not run at 1.3.0 to 1.7.0.
- At 1.43.1 all 203 camera items held, and 7 of the 98 scene items differed.
- At 1.28.0, 155 camera items held, 12 differed and 36 could not run. 58 scene items held, 7 differed and 33 could not run.

## The releases, and their order

A version of the target is a release of the npm package `@babylonjs/lite`. The npm record lists 60, from 0.1.1 (2026-06-04) to 1.43.1 (2026-12-03), and names the commit of each. `discs/babylon-lite/versions.toml` holds the list, in the order this run uses: by version number. The order is written in that file, so that no program has to assume how a target numbers its releases.

Two of the 60 are left out of the order:

- **2.0.0.** npm marks it as released in error. It is dated between 1.10.0 and 1.11.0.
- **1.38.0-preview.** It is a second label on the commit of 1.38.0.

That leaves 58 releases on 55 commits. Three pairs share a commit: 1.18.0 and 1.19.0, 1.27.0 and 1.28.0, 1.39.0 and 1.39.1. A commit is run once, and each of its releases gets its outcome.

Commits between two releases are not run. So an end of a range is known to the release, and not to the commit.

## How a release is checked

`bench/ranges.py` does it, and `bench/README.md` says how to run it. For each commit it writes the library's `src` and `shaders` into a scratch directory, lays each area's probes out with the helper files they import, and runs vitest once. Nothing is built: `@babylonjs/lite` is read from `src/index.ts`, as `bench/notes.py check` does it.

A probe file gets one of three outcomes, by the rule of `bench/notes.py`:

- **holds:** every test in the file passed;
- **differs:** a test failed, and its first error is a failed assertion;
- **could not run:** anything else.

An item with two different probe files holds when both hold. It differs when either differs. Otherwise it could not run.

The runner is what `npm install` makes today from the drills' `checks/runner-package.json`. That file gives ranges of versions, and not one version. So the results file names the versions that were installed.

## The rules, fixed now

1. **1.39.0 first.** Every item must hold at 1.39.0, the release its probe was written at. If one does not, the tool or the copy is at fault, and the run stops until that is found.
2. **The shim is loaded at every release.** One setting for the whole run is simpler to state than a setting chosen release by release. Before the run, the tool is run with and without the shim at 1.28.0 and 1.39.0. If an outcome changes with the shim at a release where the library runs without it, the note lists each such item, and the shim is then loaded only at 1.3.0 to 1.7.0.
3. **One release is run twice.** 1.39.0 is run a second time with nothing changed. If an outcome differs between the two, the tool is not steady, and each such item is listed.
4. **A release is run once.** Nothing is run again until it holds. If a run is stopped and goes on, the note says so.
5. **An end is seen only by `differs`.** An end of a range is seen when the release next to it was run and the probe differed there. When that release could not run, the range says "could not run" for that side, and no more. A probe that could not run may mean the library changed, as when a name is not yet exported. It may also mean the probe's own set-up does not fit that release. This run does not tell the two apart.
6. **Every end is read.** For each item, the first failure line at the release next to each end is kept. I read them all, and sort the `could not run` ends by their first line. I give the counts by kind, and I do not call such an end a change in what the item says.
7. **A hole is reported, and is not smoothed.** If an item holds, then does not, then holds again, its range runs from the first holding release to the last, and the stretch between is listed with it.
8. **No item is changed.** An item's words, its probe and its other keys stay as they are. This run adds each item's range, and nothing else.

## Added 2026-12-07, after the sweep and before "What came": a second sweep

This is a change to rule 4, made after the first results were seen. It is written here before the second sweep is started.

**Why.** Two scene items came out with holes: `fw9-r07` and `fw10-r08`. For `fw10-r08`, the scratch run of 2026-12-06 and this run do not agree at 1.43.1: the item held there in scratch, and it differs there in this run. Each of the two probes waits 20 milliseconds by the clock for the library to finish its work (`settle` in the writers' `scene-helpers.ts`). The three areas were swept side by side on one machine, and another run's tries were being sent and graded on it. So an outcome may turn on how busy the machine was. Rule 3 cannot catch that: at 1.39.0 every item of every area held both times.

**What is done.** The whole sweep is run a second time: the three areas, side by side, with the same commands. Each area's second sweep is kept in `results-again.json`, beside its `results.json`. Nothing in `results.json` is changed, and each range is still made from it. The second sweep is there to count the outcomes that are not steady. It is not there to choose the better of two outcomes.

**How it is read.** An outcome is **not steady** when the two sweeps give one item two different outcomes at one release. Each such item is listed, with its releases. Two sweeps that agree do not show that an outcome is steady. They show that it did not move in two runs.

**What it would change.** If the outcomes that are not steady are all at the items with holes, then the holes are the probes' and not the library's, and they do not show that a range needs its stretches. If many items have one, a range made from one sweep cannot be trusted, and the job needs more than one sweep each time it comes back.

**Not decided here:** how `ranges.toml` should carry an outcome that is not steady. That is decided when the count is known, and so after the results. The note will say what was decided.

**My guess:** fewer than ten items have an outcome that is not steady. All are scene items, and each one's probe calls `settle`.

## Where the answer is kept

- `results.json`, in this directory and in the camera and scene runs of the same name: each item's outcome at each release, and the first failure line where it did not hold.
- `discs/babylon-lite/<area>/1.39/items/ranges.toml`: each item's range, made from that file by `bench/ranges.py table`. `bench/ranges.py check` makes it again and compares, so the two cannot drift apart unseen.

The range is kept beside `items.toml`, and not in it. `items.toml` is made from the runs' lists of notes, and `bench/items.py check` holds it to them byte for byte. A range comes from another source and will move more often.

## My guesses, for camera and scene

- No item has a hole.
- The earliest ends fall at few releases: no more than eight different releases in each area. In the scratch runs the animation items' fell at six.
- Fewer than half of the camera items, and fewer than half of the scene items, hold at 0.1.1.
- More than half of the ends that are not at the oldest or newest release are `could not run`, and not `differs`. At 1.28.0, 36 of the 48 camera items that did not hold could not run.
- The seven scene items that differed at 1.43.1 all change at one release.

## What each outcome would change

- **Most ranges are wide.** Then one set of items serves many releases, and a disc needs a new item only where a range ends. That is the layout the design note proposes.
- **Most ranges are narrow, or end at `could not run`.** Then the probes are tied to their release more than the items are, and a range found this way is a lower bound. Probes would have to be written to reach the library the way a user does, before ranges can be trusted.
- **Items have holes.** Then "earliest" and "latest" are not enough to say where an item is true, and the format needs the stretches.

## What it does not cover

- **Items with no probe:** 203 in camera and 38 in scene. Nothing shows at which releases they are true.
- **The ast-grep guides.** They are not items yet, by the design note.
- **Whether a probe tests its item.** A probe may test more than its item says, or less. A probe that holds shows that the probe holds.
- **An item that is true in other words.** Each probe was written at 1.39.0. If an older release did the same thing under another name, the probe does not hold there, and this run cannot see that the item would, reworded.
- **A reader.** No model reads anything here. Whether a reader needs an item at a release is a question for a run with tries.

## What is not known

- Whether the runner's newer versions change an outcome. The pins run had vitest 5.1.0; a fresh install today gives a later one.
- Why a probe could not run, beyond its first failure line.
