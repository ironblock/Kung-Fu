# Does telling a student to rely on its notes cut the hunt?

Written by Claude Opus 5.6 on 2027-01-01, before any attempt. The maintainer said go that day, for about 84 attempts by a Haiku model, at about $2 of list price. Each later change is in "Changes after this was written", with its date.

## Why

In [`2026-12-31-cost-trial`](../2026-12-31-cost-trial/README.md), notes did not make an answer cheaper for a student that can search. In 46 of 56 reports, the student said that it had held its notes against the library or a test. So it paid for the notes and for the search.

No request in that trial told a student to rely on its notes. This trial does. Does the student then hunt less, and does it still get the answer right?

## The stances

All are the same Haiku model at effort `medium`, with two attempts at each of 14 tasks: 28 attempts a stance, and 84 in all.

| Stance | Notes | The request |
| --- | --- | --- |
| `none` | none | that of `package-a` in the last trial, word for word |
| `picked` | the one to four notes that the task needs | that of `picked` in the last trial, word for word |
| `rely` | as `picked` | as `picked`, with two more sentences |

The two sentences are:

> Rely on them, and do not check them against the library again. Look in the library only for what they do not say.

- **The rest is the last trial's.** The tasks, the app, the notes, the tools, the limits on the students and the price are the same. `trial.py` here runs that trial's script.
- **`none` and `picked` run again,** because a model or a harness can change from one day to the next. The old attempts are not pooled with the new ones.
- **No sifu of its own.** In the last trial, an Opus model with the `picked` notes was right on 13 of the 14 tasks, all but C4. It did not read the two new sentences. Opus for 14 more attempts would cost about $7.

## The rule

The price of an attempt, the ratio and its interval are those of the last trial, and so are the rule's five answers. A fifth is the size that matters.

- **The main pair** is `rely` against `none`.
- **The second pair** is `rely` against `picked`: what the two sentences do.
- **The third pair** is `picked` against `none`, which repeats the last trial.

**Passing** is compared by `bench/rule.py`, at a quarter, without C4. C4's check asks for more than its request says, and every attempt at it failed last time. C4 stays in the price.

With 26 attempts a stance, that rule sees only a large loss. So I also read each failure of `rely`. I count those where the student relied on a note that is wrong, or that can be read two ways.

**Did the sentences work?** No rule decides on these, which say whether the student hunted less:

- library files named
- text that came back
- reasoning
- reports that say the notes were checked

**Tried on made-up students** with `trial.py simulate`, with the spread of the last trial, 0.19 within a task. A true saving of 30% is "shown" 95 times in 100. A true saving of 20% is "shown" 42 times in 100, and is called a smaller saving 45 times. With no true difference, the rule names a small one 10 times in 100.

## My guesses

1. `rely` names fewer library files than `picked`, by a quarter or more.
2. `rely` costs 10% to 20% less than `none`. The rule calls that a smaller saving, or cannot tell.
3. `picked` against `none` comes out as last time: no saving as large as a fifth.
4. `rely` is right as often as `none`, within two attempts of 26.
5. On A1, at least one attempt of `rely` takes its note in the wrong sense. It says that a write to the camera's own target is not seen. It still passes, because the advice in the note is right.

## What each result leads to

| Result of `rely` against `none` | What follows |
| --- | --- |
| A fifth or more is saved, and `rely` is not worse at passing | How notes are introduced matters more than the notes. Say so in the text that hands them over, and keep #72 for a full bout. |
| Less than a fifth is saved | The two sentences are free, so they can go in. They do not make #72 worth building. |
| No saving as large as a fifth, or more cost | For a student that can search, notes do not pay for themselves on tasks like these. I propose to close #72. |
| Cheaper, and worse at passing | Do not tell students to rely on notes that are not each tested. |
| Cannot tell | Say so. No attempts are added. |

## The order

1. Group 1: the first attempt at each task in each stance, 42 attempts, shuffled by a fixed seed.
2. If group 1 costs more than $2, stop and ask. Otherwise group 2, the second attempts.
3. Grade with the set's own checks, on the library's source at release 1.39.0. Read every failure, and sort it. Read every report, and the calls for a look outside the box.
4. `trial.py compare`, once.

## What the test takes for granted

- **The limits on the students are the last trial's, and so are the refusals.** Claude Code's permission check then refused a command in 90 of 112 Haiku attempts. I expect that again, in every stance alike. Nothing is loosened for it.
- **The notes are true.** A second agent checked each against the code. One can be read two ways, on A1. It is left as it is, because a student that relies on a note meets such faults in real use.
- **The request is clear.** A Sonnet agent read the request of `rely` on F2. It found no contradiction, and said that it would not check the notes again. It had this repository's `AGENTS.md` in its context, and it did not do the task.
- **The judges picked the right notes,** as the last README says.

## What it cannot show

- Anything beyond one library, one area and one model, on tasks chosen because these notes hold the answer.
- What happens when the notes are wrong. These were checked.
- How to pick the right notes without knowing the answer.
- What a student reasoned. The records count reasoning, and do not hold its text.

## How to run it again

```sh
python3 trial.py selfcheck
python3 trial.py launch --work W --modules M/node_modules --hide REPOSITORY --group 1
python3 trial.py launch --work W --modules M/node_modules --hide REPOSITORY --group 2
python3 trial.py grade  --pristine LIBRARY --modules RUNNER
python3 trial.py tally --strict && python3 trial.py compare
```

The last trial's README says what `M`, `LIBRARY` and `RUNNER` hold.

## Changes after this was written

None yet.
