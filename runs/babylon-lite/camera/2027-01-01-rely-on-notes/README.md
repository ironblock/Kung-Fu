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

## What came

Written on 2027-01-02, and mended the same day after a review. All 84 attempts were kept, for $1.71 at list price, one probe included. Claude Code was at 2.1.345, as in the last trial.

**Told to rely on its notes, a student paid about a quarter less.** The rule calls it shown, against a student with no notes, and against one with the same notes.

**But it got four of 26 wrong,** and three of those are its own faults. The student with no notes got one wrong, and that one is the test's. The rule cannot tell if the gap is chance.

**This trial cannot say which part saved.** The two sentences do two things: they vouch for the notes, and they limit the search. No stance was told to search less and had no notes. *Added on 2027-01-02:* [the next trial](../2027-01-02-how-to-look) had one, and the notes with such words cost 41% less than it.

| Pair | Ratio of price | The rule says |
| --- | --- | --- |
| `rely` against `none` | 0.77 (0.69 to 0.86) | shown: costs less, by a fifth or more |
| `rely` against `picked` | 0.75 (0.64 to 0.90) | shown: costs less, by a fifth or more |
| `picked` against `none` | 1.03 (0.90 to 1.18) | no saving as large as a fifth, and no cost as large as a quarter |

Over right answers only, the ratios are 0.77, 0.74 and 1.05.

**"By a fifth or more" rests on one task.** Without B5, `rely` against `none` is 0.80 (0.74 to 0.89), and the rule says "by under a fifth". With any other task left out, the answer stays.

On the 10 tasks where both were always right, the ratio is 0.79 (0.66 to 0.91). So wrong answers did not buy the saving.

| Passing, without C4 | Right | The rule says |
| --- | --- | --- |
| `rely` against `none` | 22 and 25 of 26 | cannot tell |
| `rely` against `picked` | 22 and 24 of 26 | no difference as large as a quarter |
| `picked` against `none` | 24 and 25 of 26 | no difference as large as a quarter |

### Did the students hunt less?

Yes. Each number is a mean for one attempt.

| Stance | Price | Output | Reasoning | Library files named | Text that came back | Reports that say the notes were checked |
| --- | --- | --- | --- | --- | --- | --- |
| `none` | 227,178 | 17,795 | 10,909 | 7.2 | 40,032 | |
| `picked` | 234,259 | 19,230 | 12,731 | 8.1 | 38,219 | 23 to 25 of 28 |
| `rely` | 175,800 | 13,872 | 8,319 | 4.9 | 28,078 | 1 or 2 of 28 |

The last column is what students wrote, and those of `rely` had been told not to check. By their calls, 21 of those 28 still opened the source file that their note describes. In `none` and `picked`, all 28 did.

They did not test less. 14 attempts of `rely` ran tests, against 13 of `none` and 11 of `picked`.

### The failures

10 of the 84 failed, and each has a line in its `whose.txt`.

- **G2, both of `rely` and one of `picked`.** The note says that east is -Y, and names no build of the library. It is so only in the default build. The check runs the other build too.
  - `rely/G2/1` copied the note, as it was told. That is the test's: the note and the request made it.
  - `rely/G2/2` and `picked/G2/1` knew of the other build, and assumed the default. Those are the students'.
  - The other attempt of `picked` checked the note, called it wrong for that build, and passed. Both of `none` passed.
- **F2, both of `rely` and one of `picked`.** The students'. A jump made soon after a key is let go slides on past the new place. The note does not mention it, and both reports of `rely` do.
- **C4, both of `none` and one of `picked`.** The test's, as in the last trial: its check asks for more than its request says. Both of `rely` passed.
- **B2, one of `none`.** The test's. The answer needs the order in which a browser calls listeners, and the check's made-up canvas has no such order. The reviewer ran the answer in headless Chrome, and it works.

**A student that relies on a note takes its faults too.** The regrade of 2026-11-19 had already found that G2's note says more than its test shows. Checking the notes caught that in one attempt of two here, and relying on them in none.

The disc already holds a mended note that names both builds. This trial used the older list, to match the last one.

### My guesses, beside what came

1. `rely` names fewer library files than `picked`, by a quarter or more. **Right.** 4.9 against 8.1.
2. `rely` costs 10% to 20% less than `none`. **Wrong: it saved more,** 23%.
3. `picked` against `none` comes out as last time. **Right.** 1.03, after 1.02.
4. `rely` is right as often as `none`, within two attempts of 26. **Wrong.** Three fewer.
5. On A1, an attempt of `rely` takes its note in the wrong sense, and passes. **Right.** `rely/A1/1` moves the radius and puts it back, to force an update that the library makes by itself.

### What weakens this

- **One bout is data.** `AGENTS.md` asks for two before a finding.
- **Refused commands.** The permission check refused a command in 24 attempts of `none`, 24 of `picked` and 20 of `rely`, of 28 each.
  - It came sooner in `rely`: at call 7.5 by the median, against 11 in `none` and 10.5 in `picked`. Few students got another command through after that.
  - Only 4 attempts of `none` and 8 of `rely` had none. On the three tasks that they share, the ratio is 0.90. So the saving is not shown for a student that keeps its shell.
- **These tasks suit the notes.** Judges had matched each note to its task, and no list of this kind exists for a task that nobody has judged.
- **The students could have read earlier streams.** The raw streams of this trial lay in the work folder, which was not hidden. The last trial had the same gap.
  - I searched the calls for such paths and found none. On the machine that ran it, the text that came back was searched as well, with no match.
- **One reader.** I wrote the plan, sorted the failures and read the reports.

### What follows

The table written before the run has no row for "a fifth is saved, and the rule cannot tell about passing". So this is my reading, and not the plan's:

- **Notes together with the two sentences cost less.** Without the sentences, the same notes saved no fifth, twice, for Haiku. What the sentences do alone is not known.
- **Do not hand out the two sentences yet.** A student that relies on a note takes its faults too. First each note must say no more than its test shows, and G2's old one says more.
- **The next step** is to try the two sentences with the disc's mended notes. Beside them goes a stance that is told to search little, and has no notes.
- **#72 stays on hold,** and not closed. The last trial's answer, that most of it is not worth building, held only for students that were not told to rely on their notes.

## Changes after this was written

**2027-01-01, before any attempt.** `trial.py probe` was run once on the machine, and the limits held. The plan's order does not name it. The work folder of the last trial was then moved into the hidden folder, because these students could have read it.

**2027-01-02, after the review of pull request 79.** `rely/G2/2` was sorted again, from the test's to the student's. No attempt, price or answer of the rule changed.

**2027-01-02, from the raw streams.** The Haiku model was Haiku 5.5 in all 84 attempts.
