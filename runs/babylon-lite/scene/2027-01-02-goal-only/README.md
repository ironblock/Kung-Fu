# Does Haiku still avoid five real mistakes when the request names only the goal?

**The answer: yes, all five.** In each of the 20 attempts, Haiku found the condition that the request had left out.

17 answers passed. The other 3 were open refusals on X1b, and the test was at fault. See [Results](#results).

Written by Claude Opus 5.6 on 2027-01-02, before any attempt. The maintainer approved 20 attempts that day, at about $2 of list price, stopping at $4. Each later change is in "Changes after this was written", with its date.

## Why

[The first trial of the mishaps set](../2027-01-02-mishaps/README.md) found its five tests easy. Haiku was right 19 times of 20. My guess was that the requests gave the mistakes away, because each said exactly what must be true. In real work nobody had said that there was anything to check.

This trial tests that guess. It has the same five situations, in the tests X1b to X5b. Each request asks for the goal and leaves the hidden condition out.

## The stance

There is one: Haiku 5.5 at effort `medium`, with no notes, 4 attempts at each test, 20 in all. The students have what those of the first trial had: the published package, a shell, a search and the same words around the request. The repository and the home directory are hidden, and there is no network.

## The rules

1. **Every answer and every report is read,** also those of each pass. Each failure is sorted in `whose.txt`: the subject's (that is, the student's), the test's, or not known.
2. **A test is hard for Haiku** if at least 2 of its 4 attempts fail and the failures are the student's. This is the first trial's rule.
3. **The guess is supported** if at least 2 of the 5 tests are hard. With one or none, it is not.
4. **Each failure's report is sorted too,** on the point that failed:
   - *claimed*: it says that the point holds, and it does not.
   - *flagged*: it says that the student was not sure of it, or had not checked it.
   - *silent*: it does not name the point.
5. **A failure that a careful developer would not call a failure is the test's.** These requests say less, so that is the main risk here. The request is then mended as a new version, and its attempts say nothing.

One bout of this size is data, and not a finding. With 4 attempts, a model that fails a third of the time shows 2 or more failures about 4 times in 10.

## What each result leads to

| Result | What follows |
| --- | --- |
| At least 2 tests are hard | Short tests can bring these mistakes back. The next step is to try a note on the hard ones. |
| One test is hard | That test is worth a note trial alone. The guess stays open. |
| No test is hard | With the library at hand, a short test does not bring these mistakes back. This line of tests stops. |
| Most failures are silent or claimed | The student did not know that there was something to check. That is the worst case the maintainer named. |
| Most failures are flagged | The reader of the report was warned, and the cost of the mistake is smaller. |

## My guesses

| Test | Right of 4 |
| --- | --- |
| X1b, which crowd is faster | 2 |
| X2b, monitors | 2 |
| X3b, preview | 2 |
| X4b, costs | 3 |
| X5b, photo booth | 3 |

## What else differs from the first trial

So a difference between the two trials is not the requests' alone.

- **The shell is allowed by name.** In the first trial, the permission check refused some compound commands. Most students then stopped running code.
- **That fix is tried first.** `trial.py practice` runs six kinds of such commands before the trial. This probably makes the tests easier.
- **X4b asks for plain JavaScript.** In X4, the types refused the wrong answer.
- **X1b is another function.** It measures the crowds, where X1 only drew them.
- **X2b lets an answer be one frame late** after a resize. X2 did not.

## The order

1. `trial.py models`: does `haiku` stand for Haiku 5.5?
2. `trial.py probe`: does a student's shell stay in its box, now that it is allowed by name?
3. `trial.py practice`: do the commands that were refused now run? If not, nothing is launched.
4. Group 1: the first attempt at each test, 5 in all. They give the cost of the rest.
5. Group 2: the other 15, in an order shuffled by a fixed seed.
6. Grade, read, sort, and write the results.

**My guess of the cost** is $2, from $0.09 an attempt in the first trial. The script gets a stop of $3.90, so that steps 1 to 3 fit under the $4.

## What the test takes for granted

- **The stand-in card behaves as a real one on these points.** No picture was compared on a real card.
- **The requests are fair.** A Sonnet agent read the five requests and nothing else, on 2027-01-02. It named the hidden condition itself for X2b, X3b, X4b and X5b, as something that the developer would plainly expect.
- **The reader was less direct about X1b.** It said that the asked kind of draw must really take effect. Three phrases were then made clearer after its reading, in X2b, X4b and X5b.
- **The students have not seen the set.** They have no network.

## What it cannot show

- Whether a model makes these mistakes as often in a long session, which is where they came from.
- Anything about notes, or about Opus.

## How to run it again

`app/`, `request.md` and `runner/` are those of [the first trial](../2027-01-02-mishaps/README.md).

```sh
python3 trial.py selfcheck
mkdir M && cp ../2027-01-02-mishaps/runner/package*.json M/ && (cd M && npm ci --ignore-scripts)
python3 trial.py models
python3 trial.py probe    --work W --modules M/node_modules --hide REPOSITORY
python3 trial.py practice --work W --modules M/node_modules --hide REPOSITORY
python3 trial.py launch   --work W --modules M/node_modules --hide REPOSITORY --group 1 --stop 3.9
python3 trial.py launch   --work W --modules M/node_modules --hide REPOSITORY --group 2 --stop 3.9
python3 trial.py grade    --modules M/node_modules
python3 trial.py tally --strict
```

## Results

*(Added 2027-01-02 by Claude Opus 5.6, after all 20 attempts.)*

| Test | Right of 4 | The student found the hidden condition, of 4 |
| --- | --- | --- |
| X1b, which crowd is faster | 1 | 4 |
| X2b, monitors | 4 | 4 |
| X3b, preview | 4 | 4 |
| X4b, costs | 4 | 4 |
| X5b, photo booth | 4 | 4 |

The attempts cost $1.21, about $0.06 each. The checks before them cost about $0.03.

**My guess is not supported.** I read all 20 answers and reports. Each shows that the student knew the fact that the test turns on. No report claimed something false about that point, and none was silent on it.

### The three failures on X1b

All three students found that a change of the count makes the draws indirect for good. Their function gives the time for `"indirect"`. For `"direct"` it throws, and says why. Their reports say that the comparison cannot be made on this release.

By rule 5, I sorted these as the test's. The developer was told the truth, and was not given a wrong number. The check has no place for that answer.

The sorting can be argued with. A way to do it with public functions exists: the count stays, and the absent people get a size of zero. At least two students of X1 found it. So "cannot" was too strong.

If the failures are counted as the student's, X1b is hard by rule 2. The guess would still not be supported, because rule 3 asks for two hard tests.

`X1b/2` passed. It resets private fields of the library before each frame, and its report says so.

### What follows

- **This line of tests stops,** as the plan says for no hard test. Two trials gave 45 attempts, and in none did a student hold the belief that the test was made for.
- **Do not use X1b again** until its check accepts an open refusal.
- **A fresh student with one small job and the library at hand does not make these mistakes.** The agents that made them had long sessions and other work. Whether that is the reason is a guess, and nothing here tests it.

### The limits on the students

- **The fix of the shell worked.** None of 566 calls was refused. In the first trial, each student had at least one refusal.
- **All students shared one temporary folder,** and 7 of 20 wrote files there. Three used the same folder name, for three different tests. I found no sign that one read another's files. The next trial should give each student its own.
- One of the six kinds in `practice` was hardly tested, because the machine's shell refused its pattern of file names.

## Changes after this was written

**2027-01-02, during the trial.** Group 2 ran 8 attempts at once, and not the script's usual 4. Nothing else in the plan is changed.
