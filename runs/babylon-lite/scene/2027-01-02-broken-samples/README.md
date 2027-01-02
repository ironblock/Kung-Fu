# Do notes make it cheaper to fix a known fault in sample code?

Written by Claude Opus 5.6 on 2027-01-02, before any attempt. The maintainer approved 90 attempts that day, at about $5 of list price, stopping at $8. Each later change is in "Changes after this was written", with its date.

## Why

[The last trial](../2027-01-02-goal-only/README.md) ended a line of tests. A fresh student that wrote a small piece of code found each hidden condition by itself.

The maintainer then asked for another kind. The student gets sample code with a fault that was seen in real work, and is asked to resolve it. It is an open-book test, and a runnable scene says whether the fault is gone. The maintainer's guess has two parts:

- Most models fix the fault, perhaps at the first try.
- Without notes they pay more for it, because they read the source until they find the cause.

So the cost of a fix is the main result here, and the number of right answers is the second.

## The samples

Y1 to Y5 are in [the mishaps set](../../../../discs/babylon-lite/scene/1.48/drills/mishaps/README.md). Each is the known wrong answer of an older test, `plain.ts`. Its request names the symptom and what must be true.

| Sample | The symptom |
| --- | --- |
| Y1 | Two kinds of crowd always take the same time, and both are drawn indirectly |
| Y2 | No monitor shows the live picture after a resize |
| Y3 | The page compiles the shaders of a preview that nobody opened |
| Y4 | A script says that every thing costs 0 ms |
| Y5 | A new product has no shadow in its picture |

The student also gets the set's check, as `checks/scene.test.ts`. It runs on the set's stand-in for a graphics card, and it fails when the student starts. So a student can see when it is done.

## The stances

All are Haiku 5.5 at effort `medium`, with 6 attempts at each sample, 30 in each stance.

| Stance | What its request adds |
| --- | --- |
| `none` | nothing |
| `list` | 20 facts about the library, in one order for all. Five are the facts that the samples turn on, and no sample needs the other 15 |
| `fact` | only the fact that this sample turns on, in the same words |

Both kinds of notes have the same opening. It says that they were checked against this release, and "Rely on them, and do not check them against the library again. Look in the library only for what you still need to know."

- **Each fact says how the library behaves,** and names the function that helps. None says what is wrong with the sample.
- **I knew the samples when I wrote the five facts.** So both stances are a best case. Notes that someone wrote without the fault in view may miss it.
- **The other 15 are notes of the scene disc,** made shorter. `facts/others.test.ts` runs each on 1.48.0, and all hold. The five are held by the set's checks.
- **`none` has no such opening.** So a saving is that of the notes and of those words together. In [an earlier trial](../../camera/2027-01-02-how-to-look/README.md), the last sentence alone took the price to 0.85 of that of nothing. That trial could not tell this from no change.

## The rule

The price of an attempt is that of [the cost trial](../../camera/2026-12-31-cost-trial/README.md), in units of one new input token. It counts each attempt, right or wrong.

- **The ratio** of two stances is that of the sums of the samples' mean prices.
- **The interval** draws the attempts of each sample again, and keeps the five samples. So the answer is about these five, and not about faults at large. There are three pairs, so each interval holds 98.3%.
- **A fifth is the size that matters,** as in the older trials.
- **A stance wins a pair** if the rule says that it costs less by a fifth or more. It must also have at most 2 right answers fewer.

| Pair | What it asks |
| --- | --- |
| `fact` against `none` | What is the most that a note can save on a fix? |
| `list` against `none` | Does a saving remain when the student must find the fact among others? |
| `list` against `fact` | What does the longer list cost? |

**Tried on made-up students,** with `trial.py simulate`. When the prices spread as I expect, a true saving of 30% is shown 86 times in 100, and one of 20% is 48 times. With no true difference, a saving is shown about once in 100.

These describe, and decide nothing: the seconds, the requests, the reasoning, the library files named, and the steps. A first try is right when the first run of the scene after the first edit passes.

## What each result leads to

| Result | What follows |
| --- | --- |
| `list` beats `none` | Notes are worth having for fixes, also when they are not picked for the job. Next, try notes that were written without the faults in view. |
| `fact` beats `none`, and `list` does not | The saving needs a note that is picked for the job. The next question is who picks it. |
| Neither beats `none` | For a small fault that a runnable scene shows, notes do not pay. |
| `none` is right less often by 3 or more | The notes are worth something beside the cost. Read those failures first. |
| "Cannot tell" | Say so, and draw nothing from it. |

## My guesses

- Right: at least 28 of 30 in each stance.
- `fact` against `none`: 0.5. `list` against `none`: 0.6. `list` against `fact`: 1.15.
- Right at the first try: half of `none`, and most of the other two.

## The order

1. `trial.py models`, `probe` and `practice`. If a limit does not hold, or a kind of command is refused, nothing is launched.
2. Group 1: two attempts of each stance at each sample, 30 in all. If they cost more than $2.60, stop and ask.
3. Group 2: the other 60. The script gets a stop of $7.80 for both.
4. Grade with the set's own checks, and not with the student's copy. Read every failure, and every report. Read the answers of each stance at each sample for one that passes without a fix.
5. `trial.py compare`, once. No attempts are added after that.

An attempt that ends with no result is run once more. If that fails too, it is left out and counted.

## What it cannot show

- **The maintainer's worst case,** a model that never learns that it is wrong. Here each student is told.
- **Milliseconds on a real card.** The stand-in counts draws and compiles, and no time of a real frame is measured.
- Anything beyond one small model, one library and these five faults.

## What the test takes for granted

**The requests are fair.** A Sonnet agent read the five requests, the samples and the checks, on 2027-01-02. It found a gap in three, where a right reading could fail. A sentence was added to Y2, Y3 and Y5 for that.

It said that each request names the symptom, and not the cause.

## What is new in the limits on the students

Each student has a temporary folder in its own box. In the last trial, all students shared one. `practice` checks that.

## How to run it again

```sh
python3 trial.py selfcheck
mkdir M && cp ../2027-01-02-mishaps/runner/package*.json M/ && (cd M && npm ci --ignore-scripts)
python3 trial.py facts    --modules M/node_modules
python3 trial.py models
python3 trial.py probe    --work W --modules M/node_modules --hide REPOSITORY
python3 trial.py practice --work W --modules M/node_modules --hide REPOSITORY
python3 trial.py launch   --work W --modules M/node_modules --hide REPOSITORY --group 1 --stop 7.8
python3 trial.py launch   --work W --modules M/node_modules --hide REPOSITORY --group 2 --stop 7.8
python3 trial.py grade    --modules M/node_modules
python3 trial.py tally --strict
python3 trial.py compare
```

## Results

Not run yet.

## Changes after this was written

**2027-01-02, before any attempt.** In `practice`, the shell still had the shared temporary folder. The script now hands the shell a file that sets it, and `practice` runs again before group 1. If the folder is still shared, the trial runs all the same. Each student's calls are then searched for that folder.
