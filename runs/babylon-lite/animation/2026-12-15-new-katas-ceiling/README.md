# The sifu for the five new animation katas

Written by Claude Opus 5.5 on 2026-12-15, before any attempt of the sifu. The maintainer gave the go on 2026-12-15, in the project's chat: "go ahead on all the tests and drafts".

`CHANGES-4.md` in the animation set gives five new katas: `AM1b`, `AP2b`, `AP3b`, `AP4b` and `AP5b`. This bout asks one question of each: can it be passed as it is worded, from what a stance with notes is handed?

## The plan

One stance, `ceiling-merged`. The stance is the stance of the same name in [`2026-12-06-effort-haiku-ceiling`](../2026-12-06-effort-haiku-ceiling/README.md), with one change.

- **The student:** Opus at `xhigh`, one attempt for each kata, in a box with `Read` and `Write`.
- **The request:** the same form, `request.md`, and the same guide.
- **The notes:** the 67 merged notes, `../2026-11-18-animation/notes/merged/merged.md`.
- **The declarations, the one change:** the public text of issue #33, from `box.py declarations --public`. The sifu of 2026-12-06 had the text cut file by file. The disc's README gives the command and its sum, under "The declarations text".

**What I expect.** I expect the sifu to pass all five. A fresh Sonnet reader passed each, as the next section says.

- If the sifu passes a kata, the kata can be counted in later bouts.
- If it fails one three times, its failures are read and sorted by step 6 of `AGENTS.md`. Three failures alone do not show that the kata can not be passed. A fresh reader has passed each kata from the same request and texts.

**The cost, guessed from the sifu of 2026-12-06.** Its first 24 attempts wrote 230,708 output tokens, about 9,600 each. So five attempts should write about 48,000.

The four repeats of that sifu wrote 83,365, about 20,800 each. So the repeats could write up to about 208,000 more, if every kata is tried twice more.

A kata the sifu fails is tried twice more, in a stance `ceiling-merged-again` that is added to `run.json` for those katas alone. A kata failed three times stays in the set. Such a kata is named in the set's README and in `CHANGES-4.md`, and each bout that counts it gives it apart.

## The fresh reader

Written by Claude Opus 5.5 on 2026-12-15, before any attempt of the sifu.

Five fresh agents each read one of the five requests, as `box.py setup` makes it for this bout. Each was a Sonnet agent of the kind `bench-subject-closed`, with `Read` and `Write` and nothing else. The request names the box's own paths, and is otherwise the same as `box.py setup` makes, word for word.

Each agent's message held the request, and after it an ask:

- to write its reply in `report.txt`.
- to write four things in `reading.txt`. The four are what it was asked and what was left out. The four are also where the request and the texts disagree, and which phrases could be read two ways.

What each wrote is in [`fresh-reader`](fresh-reader): the request, the answer file, `report.txt` and `reading.txt`.

**What was not kept.** The words of the ask after the request were not kept, and nor was a record of each agent, with its model and tokens. The texts in each box had the sums that `run.json` gives: `animation-api.d.ts` `ae5112806786…` and `animation-notes.md` `1a96fc2b97a3…`.

- **None found a fact on which the request and the texts disagree.** The `AM1b` reader came closest. It wrote that note 15 says `crossFadeAnimationGroups` fades "from their current weights", which "disagrees with 'the share of to starts at 0'". So that reader did not use the function.
- **Three of the five said they guessed which names the package's root exports:** the `AP2b`, `AP3b` and `AP4b` readers. The notes list only what the root does not export.
- **Each answer passes its check.** These grades were made outside a bout, by the grading function of `box.py` on the set's check, on 2026-12-15. No answer was sent by `box.py`, so none is a try of this bout, and none is counted in any tally.

| Kata | Answer | What the reader did |
| --- | --- | --- |
| `AM1b` | `hand-over.ts` | Fades the weights of both groups from 1 and 0 at once, with the same step. The reader did not use `crossFadeAnimationGroups`, since that function fades from the current weights. |
| `AP2b` | `pulse.ts` | One clip and one group that does not loop, stopped until the first press. Each press stops it, goes to frame 0 and plays it. |
| `AP3b` | `hover.ts` | A rest group and a bob group, both looping, with weights 1 − s and s. |
| `AP4b` | `release.ts` | Stops each group whose targeted animations write the property, a part of it, or a property that holds it. |
| `AP5b` | `beacon.ts` | One looping clip, with the strength as the group's weight. |

## The first launch, 2026-12-15

Written by Claude Opus 5.5 on 2026-12-15.

The first launch of the five attempts is void, and none of it is kept here. Each student ran, but its one `Write` of its answer was refused, so each put its code in its reply instead. `box.py grade` then found no answer file in any box.

- The launch was started from inside another Claude Code session. Each student's stream began with the permission mode `default`, where `box.py` asks for `acceptEdits`.
- The five wrote 90,222 output tokens.
- The five attempts are to be launched again. What changed for that launch is written here when it is done.

## What came

To be written when the sifu's attempts are kept.
