# What Haiku 5.5 knows of ast-grep, with no guide

Written by Claude Opus 5.5 on 2026-12-14, before any attempt, for [#51](https://github.com/ironblock/Kung-Fu/issues/51). The maintainer's go is written at the end, with its date. Nothing above it changes after the go.

## The question

Which of the 25 ast-grep katas does Haiku 5.5 pass with no guide, when it can run nothing? And does it know that `ast-grep outline` exists?

## Why

[#52](https://github.com/ironblock/Kung-Fu/issues/52) writes the first syllabus: the techniques that Haiku 5.5 must be taught, and the ones it needs no lesson for. This bout gives that syllabus its `none` column. [#48](https://github.com/ironblock/Kung-Fu/issues/48) settles the rule that reads the column. This bout fixes only how a kata is read by itself.

The November bouts used "a Haiku model", in the scorebook's words. That Haiku model is not this one, so the results of those bouts are not reused.

## What runs, in order

1. **A check that the student loads.** One `bench-subject-closed` student of Haiku 5.5 reads one file that has nothing to do with any kata. Its record must name the model, and the tools `Read` and `Write` and nothing else, apart from the hand-back.
2. **A fresh reader.** One fresh student of the stronger model reads one request of each set, with nothing else. For each request, it says what is asked, in what form, and what is missing. It also does the kata once.
3. **The sifu.** The stronger model is Claude Opus 5.5, as `bench-subject-closed`. It runs each kata once with no guide, and once with the whole guide of its area, on variant 1: 50 attempts.
   - The guide for `USE` is `discs/ast-grep/USE/0.51/items/facts/facts.md`.
   - The guide for `outline` is `discs/ast-grep/outline/0.51/items/outline2/facts.md`.
4. **The recall probe.** `probe.py` from `runs/ast-grep/USE/2026-11-12-probe-known`, copied unchanged into its own bout, on Haiku 5.5, with 5 recall subjects and 5 names subjects.
5. **The bout.** Haiku 5.5 as `bench-subject-closed`, with no guide, 5 attempts at each kata: 125 attempts.

## The katas

| Set | Katas | Count |
|---|---|---|
| `discs/ast-grep/USE/0.51/drills/first` | T01 to T10 | 10 |
| `discs/ast-grep/outline/0.51/drills/outline` | T01 to T04, and T06 | 5 |
| `discs/ast-grep/outline/0.51/drills/pairs` | T01 to T10 | 10 |

T05 of the `outline` set was taken out in the third study, because it turns on a thing that no guide holds.

Each kata has 4 variants. Attempts 1 to 4 use variants 0 to 3. Attempt 5 uses variant 0 for an odd kata number, and variant 2 for an even one.

## Where it is kept

- `runs/ast-grep/USE/2026-12-14-haiku-none`: this note, and the attempts on the `first` set.
- `runs/ast-grep/outline/2026-12-14-haiku-none-outline` and `…-haiku-none-pairs`: the attempts on the two `outline` sets.
- `…-sifu` beside each of those three: the sifu's attempts.
- `runs/ast-grep/USE/2026-12-14-haiku-probe`: the recall probe.

Each attempt keeps what `bench/keep.py` keeps: the request, the answer, the report and the record.

## What each outcome changes

The sifu comes first.

- **The sifu fails a kata in both of its attempts.** The kata is read first.
- **The fault is in the wording or the reference answer.** The kata is mended, and its sifu runs again.
- **The fault is elsewhere.** The kata is set aside, and the reason is written here. Haiku 5.5 runs no attempt at a kata that is set aside.
- **The sifu passes a kata in at least one attempt.** The kata goes into the bout.

Each kata of the bout is then read by itself:

- **4 or 5 of 5 passed:** Haiku 5.5 does this kata with no guide.
- **0, 1 or 2 of 5 passed:** Haiku 5.5 does not do this kata with no guide.
- **3 of 5 passed:** the kata is reported as split, and no attempts are added.

These readings feed #52. They name no technique until [#49](https://github.com/ironblock/Kung-Fu/issues/49) has cut the techniques.

From the recall probe:

- **Two or more recall subjects write `outline`, or two or more names subjects say yes to it and say rightly what it does.** Haiku 5.5 knows of `outline`.
- **No recall subject writes it, and at most one names subject says yes and says rightly what it does.** Haiku 5.5 does not know of `outline`, as far as 10 subjects can show.

## How failures are sorted

Each failure is sorted as `AGENTS.md` asks: the student's, the test's, or not known. A reply that its length limit cut off is a failure of its own kind. The sorting uses these words:

- **The student's:** the request holds what a right answer needs, and the sifu passed the kata from the same request.
- **The test's:** the request, the code or the referee made the failure. The answer does what the wording asks, and the referee refuses it.
- **Not known:** neither can be shown.

Before the bout, one made-up failure of each kind is sorted by these words, and the result is written below the go.

## What is measured

- The passes for each kata, beside the count of attempts.
- The failures, sorted, beside the passes.
- The output tokens of each attempt, and of the sifu's attempts.
- What each student wrote about how sure it was, beside whether it passed.

Seconds are written down, and they decide nothing. At least 10 replies are read whole before any reason is given for a number.

## Its size, and what it costs

125 attempts of Haiku 5.5, 50 of the sifu, 10 of the recall probe, and 4 checks.

The sifu of the second study wrote between 8,521 and 59,262 output tokens for one command, 736,977 in all for 30 attempts. So the 50 attempts of this sifu may write about 1.2 million output tokens. This guess comes from another model.

For Haiku 5.5 there is no guess yet. The bout sends 5 attempts first and counts their tokens. The guess for the whole bout is written here before the rest is sent.

## What it cannot show

- What Haiku 5.5 does with a shell and ast-grep to run. In this bout, the student writes one command and never runs it.
- Anything about another model. [#54](https://github.com/ironblock/Kung-Fu/issues/54) asks the same of Inkling 2 Mini.
- Whether a guide helps. [#52](https://github.com/ironblock/Kung-Fu/issues/52) asks that.
- How the katas map to techniques. [#49](https://github.com/ironblock/Kung-Fu/issues/49) and [#50](https://github.com/ironblock/Kung-Fu/issues/50) settle that.

## The go

Not given yet.
