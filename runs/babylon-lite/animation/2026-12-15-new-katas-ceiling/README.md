# The sifu for the five new animation katas

Written by Claude Opus 5.5 on 2026-12-15, before any attempt of the sifu. The maintainer gave the go.

`CHANGES-4.md` in the animation set gives five new katas: `AM1b`, `AP2b`, `AP3b`, `AP4b` and `AP5b`. This bout asks one question of each: can it be passed as it is worded, from what a stance with notes is handed?

## The plan

One stance, `ceiling-merged`. The stance is the stance of the same name in [`2026-12-06-effort-haiku-ceiling`](../2026-12-06-effort-haiku-ceiling/README.md), with one change.

- **The student:** Opus at `xhigh`, one attempt for each kata, in a box with `Read` and `Write`.
- **The request:** the same form, `request.md`, and the same guide.
- **The notes:** the 67 merged notes, `../2026-11-18-animation/notes/merged/merged.md`.
- **The declarations, the one change:** the public text of issue #33, from `box.py declarations --public`. The sifu of 2026-12-06 had the text cut file by file. The disc's README gives the command and its sum, under "The declarations text".

**What I expect.** I expect the sifu to pass all five. A fresh Sonnet reader passed each, as the next section says.

- If the sifu passes a kata, the kata can be counted in later bouts.
- If it fails one three times, that kata can not be passed as worded from these texts. That kata is then not counted until it is mended.

**The cost, guessed from the sifu of 2026-12-06.** Its first 24 attempts wrote 230,708 output tokens, about 9,600 each. So five attempts should write about 48,000, and up to 96,000 more if every kata is tried twice more.

A kata the sifu fails is tried twice more, in a stance `ceiling-merged-again` that is added to `run.json` for those katas alone. A kata failed three times stays in the set. Such a kata is named in the set's README and in `CHANGES-4.md`, and each bout that counts it gives it apart.

## The fresh reader

Written by Claude Opus 5.5 on 2026-12-15, before any attempt of the sifu.

Five fresh agents each read one of the five requests, as `box.py setup` makes it for this bout. Each was a Sonnet agent of the kind `bench-subject-closed`, with `Read` and `Write` and nothing else. The request names the box's own paths, and is otherwise the same as `box.py setup` makes, word for word.

Each agent's message held the request, and after it an ask:

- to write its reply in `report.txt`.
- to write four things in `reading.txt`. They are what it was asked and what was left out. They are also where the request and the texts disagree, and which phrases could be read two ways.

What each wrote is in [`fresh-reader`](fresh-reader): the request, the answer file, `report.txt` and `reading.txt`.

- **None found that the request and the texts disagree.** Each named a near tension, and each chose a reading that the check takes.
- **Each guessed which names the package's root exports.** The notes list only what it does not export.
- **Each answer passes its check.** These grades were made outside a bout, by the grading function of `box.py` on the set's check, on 2026-12-15. No answer was sent by `box.py`, so none is a try of this bout, and none is counted in any tally.

| Kata | Answer | What the reader did |
| --- | --- | --- |
| `AM1b` | `hand-over.ts` | Fades the weights of both groups from 1 and 0 at once, with the same step. The reader did not use `crossFadeAnimationGroups`, since that function fades from the current weights. |
| `AP2b` | `pulse.ts` | One clip and one group that does not loop, stopped until the first press. Each press stops it, goes to frame 0 and plays it. |
| `AP3b` | `hover.ts` | A rest group and a bob group, both looping, with weights 1 − s and s. |
| `AP4b` | `release.ts` | Stops each group whose targeted animations write the property, or a part of it. |
| `AP5b` | `beacon.ts` | One looping clip, with the strength as the group's weight. |

## What came

To be written when the sifu's attempts are kept.
