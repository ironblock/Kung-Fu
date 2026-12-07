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

*(Added 2026-12-07, after the second sweep. The "Why" above is wrong about one of the two probes. `fw9-r07`'s probe calls `settle`, which waits 20 milliseconds. `fw10-r08`'s probe does not call it: it waits 5 milliseconds by its own `setTimeout` between frames. Both wait by the clock, which is the point the paragraph makes.)*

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

## What came, 2026-12-07

Written by Claude Fable 5.2 on 2026-12-07, after both sweeps.

Most items hold at most releases, and every item but eight holds at the newest one. Most older ends are `could not run`, so most ranges are lower bounds on that side. Two items have holes, and they are the only two whose outcome moved between two sweeps. Whether their holes are the probes' or the library's, this run cannot say.

### The rules, one by one

1. **1.39.0 first.** All 457 items held at 1.39.0: 156 animation, 203 camera, 98 scene. The sweep then went on.
2. **The shim.** The agent that built the tool ran each area with and without the shim at 1.28.0 and 1.39.0, before this plan was written, and reported that no item changed. I ran the same on 2026-12-07, after both sweeps, and compared each item's outcome, probe, test name and failure line with `results.json`: no item of any area differs at either release. So the shim stayed loaded at every release. Neither check's files are kept in the repository.
3. **1.39.0 twice.** After the first sweep, each area was run at 1.39.0 again into a scratch file. All 457 items held again. The scratch files are not kept. The second sweep is a third run of 1.39.0, and it is kept: all 457 held there too.
4. **A release is run once.** Neither sweep was stopped. The added section above changed this rule: the whole sweep was run a second time.
5. to 7. See "The ends" and "The holes", below.
8. **No item is changed.** No item and no probe changed. Under `discs/` this run added the three `ranges.toml` files and `discs/babylon-lite/versions.toml`, the order of the releases.

The runner that `npm install` made was node 22.23.4 with vitest 5.1.2, vite 8.4.1 and typescript 6.0.3, in both sweeps. Each results file names every installed version.

### The ranges

Each count is from the first sweep. There are 58 releases.

| | animation | camera | scene |
|---|---|---|---|
| Items with a probe | 156 | 203 | 98 |
| Hold at every release | 55 | 15 | 0 |
| Hold at 1.43.1, the newest | 156 | 203 | 90 |
| Releases an item holds at: the median | 51 | 47 | 38.5 |
| The fewest | 23 | 13 | 13 |
| Older end is `differs` | 75 | 19 | 17 |
| Older end is `could not run` | 26 | 169 | 81 |
| Newer end is `differs` | 0 | 0 | 8 |
| Items with a hole | 0 | 0 | 2 |

No item holds nowhere. No scene item holds before 1.8.0.

The release an item first holds at, for the items that do not hold at 0.1.1:

- **Animation, 6 releases:** 1.3.0 (8 items), 1.4.0 (34), 1.8.0 (7), 1.9.0 (11), 1.25.0 (1), 1.31.1 (40).
- **Camera, 12 releases:** 0.2.0 (11), 1.0.0 (26), 1.4.0 (2), 1.8.0 (60), 1.9.0 (22), 1.15.0 (13), 1.16.0 (1), 1.27.0 (5), 1.29.0 (30), 1.31.0 (12), 1.37.1 (1), 1.38.1 (5).
- **Scene, 16 releases:** 1.8.0 (27), 1.9.0 (8), 1.11.0 (2), 1.12.0 (2), 1.13.0 (5), 1.16.0 (5), 1.17.0 (2), 1.18.0 (4), 1.20.0 (1), 1.23.0 (1), 1.27.0 (1), 1.29.0 (2), 1.30.0 (4), 1.31.0 (26), 1.35.0 (3), 1.38.1 (5).

The eight scene items that do not hold at 1.43.1 in the first sweep: six last hold at 1.43.0 (`fw10-r06`, `fw10-r08`, `fw7-n07-mended`, `fw7-n31-mended`, `fw8-n20-mended`, `fw9-r05-mended`) and two at 1.40.0 (`fw10-r03-mended`, `fw10-r14-mended`). Each differs by a failed assertion. `fw10-r08` held at 1.43.1 in the second sweep. The other seven came out the same both times.

For scale: 0.1.1 is of 2026-06-04, 1.8.0 of 2026-07-06, 1.39.0 of 2026-11-09 and 1.43.1 of 2026-12-03, by npm's record. Ten releases came after 1.39.0 in under four weeks, and 449 of the 457 items hold at the last of them.

### The ends

I read the first failure line at every end. I read them grouped: each different line once, with the count of items that have it and the release each first holds at. I did not open the probes behind them, but for the two with holes.

**The 276 older ends that are `could not run`,** by the kind of their first line:

| Kind | animation | camera | scene |
|---|---|---|---|
| A name is not a function | 22 | 158 | 59 |
| A property of nothing is read | 4 | 8 | 14 |
| A module is not there | 0 | 0 | 8 |
| `requestAnimationFrame is not defined` | 0 | 3 | 0 |

- For 94 of them the name is `createNullEngine`: 7 animation, 60 camera, 27 scene. Each of those items first holds at 1.8.0. A probe makes its engine with that function, so before 1.8.0 the probe cannot be set up. That is the probe's limit. It does not show that what the item says was false at 1.7.0.
- For 85 of the 239 "name is not a function" ends, the name that is missing is in the item's own words: 8 animation, 61 camera, 16 scene. I counted that by a search of the item's `text` and `steps` for the name as a whole word, and did not read each one. Four ends are left out of the 85, where the name is the probe's own (`f`, `attach`). For those 85, the item is about a function the release does not have.
- The 8 scene ends of "a module is not there" are probes that import a file from inside the library's source (`scene-lights-ubo`, `render-task-base`). The file is not there before 1.31.0.

So rule 5 stood: this run cannot say, for a `could not run` end, whether the library changed or the probe does not fit. The counts above are as far as it goes.

**A `differs` end is not always a change in what the library does.** Rule 5 calls an end seen when the probe differed at the next release. Two things I read weaken that:

- 32 of the 111 older `differs` ends fail with "expected undefined to be" some value: 29 animation, 1 camera, 2 scene. All 29 animation ones first hold at 1.4.0. The library there has no such field yet. That is a thing missing, in the form of a failed assertion.
- At least 6 `differs` ends are an assertion around a call that threw because a name is not a function. Two say so in their line: camera `fw3-n30` and scene `fw7-n20-mended`. Four more expect a `RangeError` from a function the release does not have, and get a `TypeError`: camera `fw1-n30`, `fw2-n30` and `edit-38` with `projectWorldToScreen`, and `edit-07` with `setCameraLimits`. By the outcome rule the six are `differs`. By what happened they are `could not run`. I did not open every probe, so there may be more.

### The holes, and the second sweep

Two scene items came out with holes in the first sweep, and none in animation or camera.

The second sweep ran the same 457 items at the same 58 releases: 26,506 outcomes, from 25,135 runs of an item at a commit, since three pairs of releases share a commit. **14 of the outcomes are not the same in the two sweeps. All 14 are of the two items with holes.** None of the 14 is at a release that shares a commit.

| | Outcomes | Not the same twice | Items |
|---|---|---|---|
| animation | 9,048 | 0 | 0 |
| camera | 11,774 | 0 | 0 |
| scene | 5,684 | 14 | 2 |

Both items still have holes in the second sweep. So the second sweep does not take the holes away. It shows that these two probes do not give one outcome each time.

- **`fw9-r07`,** from 1.29.0 on, 26 releases. It differs at 8 of them in each sweep, by the same test and line each time: "expected [ 1 ] to deeply equal [ 2 ]". The two sweeps agree on 4 of those releases (1.30.0, 1.40.1, 1.40.2, 1.43.0) and disagree at 8 others. Its hole at 1.30.0 is the same in both sweeps.
  - **It fails more often from 1.40.1 on.** From 1.29.0 to 1.40.0, 20 releases, it differs at 3 in the first sweep and 5 in the second. From 1.40.1 to 1.43.1, 6 releases, it differs at 5 and at 3. That is 8 of 40 outcomes against 8 of 12.
  - 1.40.1 is also the release at which `fw10-r03-mended` and `fw10-r14-mended` stop holding, the same way in both sweeps. Their probes draw thin instances too.
  - So the library may well do something else with thin instances from 1.40.1, and this probe may see it some of the time. I saw the split after I had the numbers, so it is a lead and not a test.
- **`fw10-r08`,** from 1.31.0 on, 24 releases. It differs at 2 of them in each sweep, and at no release in both.
  - At 1.14.0 and 1.15.0 it could not run in the first sweep and differs in the second. The outcome rule calls a file `differs` when any of its tests failed an assertion, and `could not run` only when none did. One test of the file dies there in both sweeps, on a name that is not a function. Another, "a new mesh that already has instances", failed its assertion in the second sweep and passed in the first.
  - That same test fails in both sweeps from 1.9.0 to 1.13.0, and passes in both from 1.16.0. So its outcome also turns on the release.
  - The table gives this item `after = "differs"`, at 1.43.1, and 1.43.1 is in its own `unsteady` list. That end is not seen: the item held there in the second sweep.

Both probes draw thin instances on a running scene and then wait by the clock: `fw9-r07` by `settle`, 20 milliseconds, and `fw10-r08` by a 5 millisecond `setTimeout` between frames. 19 items have a probe that waits by the clock in its own file: 5 camera and 14 scene. The other 17 came out the same in both sweeps. I searched each probe's own file, and not the helpers it calls.

**What the second sweep can and cannot tell.** The added section said: if the outcomes that are not steady are all at the items with holes, "the holes are the probes' and not the library's". They are all at those items. But that test cannot tell a probe that fails by chance at any release from a probe whose chance of failing turns on the release. What was seen fits the second better: both probes fail more at some stretches of releases than at others. So the holes are not shown to be the probes' alone.

The machine was busy during both sweeps: another run's tries were sent and graded on it. An area's first sweep took 52 to 71 minutes of probe time, and its second 60 to 78.

**What was decided for `ranges.toml`,** after the results, as the added section said it would be. The table names the second sweep in a key `again`. A range has a key `unsteady`: the releases at which the two sweeps gave another outcome. Every other key is still made from the first sweep alone, so the two holes stay in the table as they came, each beside its `unsteady` list. `bench/ranges.py check` makes the table again from both files. I chose that over taking the better of two outcomes, and over leaving the two items out: either would hide that these two probes are not steady.

### Each guess, beside what came

- **No item has a hole.** Right for camera. Wrong for scene: two items, in both sweeps.
- **The earliest ends fall at no more than eight releases in each area.** Wrong: 12 in camera, 16 in scene.
- **Fewer than half hold at 0.1.1.** Right: 15 of 203 camera items, and no scene item.
- **More than half of the ends are `could not run`.** Right: 169 of 188 in camera, 81 of 106 in scene.
- **The seven scene items that differed at 1.43.1 all change at one release.** Wrong: five change at 1.43.1 and two at 1.40.1.
- **Fewer than ten items are not steady, all scene, each with a probe that calls `settle`.** Two items, both scene. One of the two does not call `settle`.

### Beside the earlier runs

- **The scratch run of animation, 2026-12-06:** 8,580 outcomes, 156 items at 55 commits. Every one is the same in the first sweep.
- **The scratch runs of camera and scene at three releases:** the counts agree at 1.28.0 and 1.39.0, and for camera at 1.43.1. For scene at 1.43.1 scratch had 7 items that differ and the first sweep has 8. The eighth is `fw10-r08`. I compared counts here, and not each item.
- **[`2026-11-19-notes-at-pins`](../2026-11-19-notes-at-pins/README.md):** three of its seven commits are release commits: 1.3.0, 1.18.0 and 1.39.0. At each, all 67 of its notes have the outcome their items have here: 201 of 201. That run had vitest 5.1.0 and this one 5.1.2, so for these the newer runner changed nothing. Its other four commits are not releases, and this run did not run them.

### What it changes

The plan named three outcomes. The first two both came, and the third is open.

- **The ranges are wide.** The plan fixed no size for "wide", so this is my reading of the table: the median item holds at 51, 47 and 38.5 of 58 releases. At the newer side, where a disc's reader will be, eight of 457 items stop holding in ten releases and 24 days, and seven of those the same way twice. All eight are scene items: 8 of 98. So a disc needs a new item only where a range ends, as [`design/discs.md`](../../../../design/discs.md) proposes.
- **Most ranges end at `could not run`,** which is the plan's second outcome: 276 of the 457. For camera it is 169 of 203, and for scene 81 of 98. The plan said what follows: "the probes are tied to their release more than the items are, and a range found this way is a lower bound. Probes would have to be written to reach the library the way a user does, before ranges can be trusted." That stands for the older side. For 87 of the camera and scene ends the cause is the probe's own set-up. A range's `earliest` here means "the probe runs and holds from this release". The item may have been true before it.
- **Whether the format needs stretches is open.** Two items have holes in both sweeps. One hole is the same in both. Whether the library is behind any of them was not found out. The format keeps `holes`, and now `unsteady` beside them.
- **A probe that waits by the clock can give two outcomes.** Two of 19 did. A range from one sweep is not to be trusted for such a probe. The cheap guard is the one used here: sweep twice and list what moved. It does not say why an outcome moved.

### What was not done, and what is not known

- **Why the eight scene items stop holding at 1.40.1 and 1.43.1.** I read each one's failure line and nothing more. Each may be a change in the library that makes the item false there, or a probe that tests more than its item says. Each needs a reader before the item is changed or given an end. That is work for the item's next version, and it is not done here.
- **The 241 items with no probe** have no range.
- **Whether the two unsteady probes can be made steady, and what the library does with thin instances from 1.40.1.** They are the writers' probes, and rule 8 kept them as they are. One probe run many times at one release, on a quiet machine, would tell chance from the release.
- **Commits between releases** were not run.
- **The same sweep on a quiet machine.** Both sweeps ran beside other work. I do not know whether `fw9-r07` and `fw10-r08` would be steady on a machine doing nothing else.
- **The older ends, one by one.** I read them grouped by line. For a `could not run` end I did not find out whether the item was true at that release in other words.

### What the review changed, 2026-12-07

An agent with no part in the run reviewed this note and the tool against the results files. It recomputed every count. These were wrong or said too much, and are corrected above:

- **"No hole stayed the same in two sweeps"** was false: `fw9-r07`'s hole at 1.30.0 is the same in both. I had argued that its four shared failures were near what chance gives. That left out that it fails four times as often from 1.40.1 on, where two other thin-instance items stop holding. "The holes are the probes' and not the library's" and "the format does not need stretches" are taken back.
- **The reason I gave for `fw10-r08` at 1.14.0 and 1.15.0** was wrong. The rule does not take a file's first error. It calls the file `differs` when any test failed an assertion.
- **"2 `differs` ends are an assertion around a call that threw"** was an undercount: at least 6.
- **"89 in the item's own words"** counted four names that are a probe's own. It is 85, and the fields searched are now named.
- **Rule 8** left out `versions.toml`.
- **"What it changes"** kept the plan's first outcome and dropped what the plan said follows from the second. It is put back.
- **26,506 outcomes** are from 25,135 runs.

The review also found that `ranges.py table --again` took any results file of the area as a second sweep: one that was stopped early, one made with another runner, or the first file itself. It now refuses each, and `check` does too. `check` also fails when a `results-again.json` of the area lies beside the results file and the table does not name it.

The scratch runs, both shim checks and the second run of 1.39.0 are not kept, so the reviewer could not check what this note says of them.
