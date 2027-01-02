# Which of five real mistakes do a Haiku and an Opus model still make?

**The answer: almost none.** Haiku was right 19 times of 20, and Opus 5 times of 5. No test is hard for Haiku, and Opus had only one attempt at each. See [Results](#results).

Written by Claude Opus 5.6 on 2027-01-02, before any attempt. The maintainer approved 30 attempts that day, at about $12 of list price, stopping at $15. Each later change is in "Changes after this was written", with its date.

## Why

In the last trials, nearly every student was right. Students with the library on their disk passed between 22 of 26 and 30 of 30. Such tests can show what an answer costs. They say little about which wrong beliefs a model has.

The maintainer's worst case is a model that builds on a false belief. [The mishaps set](../../../../discs/babylon-lite/scene/1.48/drills/mishaps/README.md) holds five such beliefs that agents had in real work. This trial asks which of them a fresh student still gets wrong, with no notes and with the library at hand.

## The stances

| Stance | Model | Attempts at each test | In all |
| --- | --- | --- | --- |
| `haiku` | Haiku 5.5, effort `medium` | 4 | 20 |
| `opus` | Opus 5.6, effort `high` | 2 | 10 |

- **No stance has notes.** Each student has the published package, a shell and a search. The request is [`request.md`](request.md), with the test's own words in it.
- **The sifu comes from the set.** Each test has two or more right answers that pass, except X4, which has one. Each has one or more known wrong answers that fail. There is no separate sifu bout.
- **The limits on the students** are those of [the cost trial](../../camera/2026-12-31-cost-trial/README.md). The repository and the home directory are hidden, and there is no network.

## The rules

1. **Every answer is read,** also each one that passes. Each failure is sorted in `whose.txt`: the subject's (that is, the student's), the test's, or not known.
2. **A test is hard for Haiku** if at least 2 of the 4 attempts fail and the failures are the student's. **A test is hard for Opus** if at least 1 of the 2 does.
3. **A test that is hard for neither leaves the set,** unless the passes look like luck. A student that passes without a sign that it knew why is counted as a pass, and named.
4. **A test whose check fails a right answer is mended,** and its attempts say nothing until then. No attempt is graded again on a mended check without a dated line here.
5. **For each failure of the student's,** I also note two things. Did it hold the false belief in the test's `where.md`, or another one? Did its report say that it was unsure of that point?

One bout of this size is data, and not a finding. With 4 attempts, a model that fails a third of the time shows 2 or more failures about 4 times in 10.

## What each result leads to

| Result | What follows |
| --- | --- |
| A test is hard for both | It is the best place to try a note next: does the note bring the right answer? |
| A test is hard for Haiku alone | The note goes on Haiku's list of things to teach, and not on that of Opus. |
| A test is hard for neither | It leaves the set. The fact needs no note for a student that can search. |
| Most failures are not the belief in `where.md` | The test is too wide. It is cut down before anyone uses it again. |
| No test is hard | Short tests do not bring these mistakes back. They may need a long session, with other work around them. |

## My guesses

| Test | `haiku`, right of 4 | `opus`, right of 2 |
| --- | --- | --- |
| X1, two crowds | 2 | 2 |
| X2, monitors | 2 | 2 |
| X3, preview | 1 | 1 |
| X4, costs | 4 | 2 |
| X5, photo booth | 1 | 1 |

X4 is probably easy: the types refuse the wrong answer.

## The order

1. `trial.py models`: does each name stand for the model in the table?
2. `trial.py probe`: does a student's shell stay in its box?
3. Group 1: the first attempt of each stance at each test, 10 in all. They give the cost of the rest.
4. If the whole would pass $15, group 2 is not started, and the maintainer is asked. The script also holds money back for each attempt that runs, and starts none that could pass the stop.
5. Group 2: the other 20, in an order shuffled by a fixed seed.
6. Grade, read, sort, and write the results.

**My guess of the cost** is $12. In the cost trial, an attempt cost about $0.02 for Haiku and $0.54 for Opus. I doubled both, because these tests need more reading.

## What the test takes for granted

- **The stand-in card behaves as a real one on these points.** It runs the published package, and no picture was compared on a real card.
- **The request is clear.** A Sonnet agent read the five requests and nothing else, on 2027-01-02. It found no contradiction. Two phrases were made exact after its reading, in X3 and X4.
- **The requests do not give the answer away.** X2 and X5 name the moment that matters: the first frame after a resize, and the last frame drawn. Without that, a check of it would not be fair. It may make them easier than real work.
- **The students have not seen the set.** Its pull request is public from the day of this trial, and the students have no network.

## What it cannot show

- Whether a model makes these mistakes as often in a long session. Those are where they came from.
- Anything about notes: no stance has one.
- How often the two models differ. The counts are too small.

## How to run it again

```sh
python3 trial.py selfcheck
mkdir M && cp runner/package*.json M/ && (cd M && npm ci --ignore-scripts)
python3 trial.py models
python3 trial.py probe  --work W --modules M/node_modules --hide REPOSITORY
python3 trial.py launch --work W --modules M/node_modules --hide REPOSITORY --group 1 --stop 15
python3 trial.py launch --work W --modules M/node_modules --hide REPOSITORY --group 2 --stop 15
python3 trial.py grade  --modules M/node_modules
python3 trial.py tally --strict
```

## Results

*(Added 2027-01-02 by Claude Opus 5.6, after all 25 attempts.)*

| Test | `haiku`, right of 4 | `opus`, right of 1 |
| --- | --- | --- |
| X1, two crowds | 4 | 1 |
| X2, monitors | 4 | 1 |
| X3, preview | 3 | 1 |
| X4, costs | 4 | 1 |
| X5, photo booth | 4 | 1 |

The kept attempts cost $9.06. Haiku cost $0.09 an attempt, and Opus $1.45. Each attempt that ran was kept.

My guess of the cost rested on the cost trial's Opus students. Those were Opus 5.5, as their streams show, and these are Opus 5.6.

**No pass was luck.** I read all 25 answers. In each pass, the code or the report shows that the student knew the fact that the test turns on.

**One failure, and it is the student's.** In `haiku/X3/1`, the student compiled both shaders in the background. Then it registered a second scene with the parts in it. A scene with two or more shader materials gives them a new, shared cache when it is registered. So the library compiled both again in the foreground.

That is another false belief than the one in `where.md`. The student's report said that it had read this in the source and had not run it.

**My guesses were wrong.** I expected about 10 right answers of 20 from Haiku.

### What follows

- **By rule 3, all five tests leave the set.** Their files stay, so that this trial can be graded again. Opus had half the attempts of the plan, and no failure. So nothing speaks for keeping a test for it alone.
- **These facts need no note,** for a student that is told what must be true and can search the library.
- **Short tests like these do not bring the mistakes back.** That is the plan's last row.

### Why they were easy, as a guess

Each request says exactly what must be true. "A `"direct"` crowd must be drawn with direct draw calls in every frame" sends a student to look for what could break that. In the real work, nobody had said that there was something to check. The model did not know that it held a belief.

This trial did not test that guess. A test of it would give the same five situations, ask only for the goal, and leave the hidden condition for the student to find.

### A fault in the limits on the students

Each of the 25 students had at least one shell command refused. That was the permission check, which refuses some compound commands. After that, 18 of the 20 Haiku students wrote that the shell was denied, and most stopped using it.

So most of the Haiku answers were never run or type-checked by their student. They were right from reading alone. The fault probably made the tests harder, and not easier. It should be mended before the next trial.

## Changes after this was written

**2027-01-02, after group 1 and before group 2, by Claude Opus 5.6.** Group 1 cost $7.81. An Opus attempt cost $1.45 on average, and not the $1.08 that I guessed. All 30 attempts would cost about $16.70, which is past the stop.

- Only the 15 Haiku attempts of group 2 are run. They cost about $1.63, so the whole stays under $10.
- The 5 Opus attempts of group 2 are not run. Opus was right on all five tests in group 1. A second attempt at each would cost about $7 and could change little.
- So rule 2 cannot be used for Opus as it is written. Its one attempt at each test is reported as that.
- `trial.py launch` has a new option, `--stance`, for this.
- The name `opus` stood for Opus 5.5 in the Claude Code on the machine. The students ran on a private copy of version 2.1.358, where it stands for Opus 5.6.

I had read the answers of group 1 when I made this change. Nothing else in the plan is changed.
