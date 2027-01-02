# Was it the words, or the form of the note?

**The answer: with the same words, the rule finds no gap as large as a quarter.** Real output cost 1.05 of what claims cost, where the last trial had 1.46. But more than half of that change is not the words: the same claims cost a fifth more than they did then. See [Results](#results).

Written by Claude Opus 5.6 on 2027-01-02, before any attempt. The maintainer approved 104 attempts that day, at about $1.40 of list price, stopping at $1.80. Each later change is in "Changes after this was written", with its date.

## Why

In [the last trial](../2027-01-02-how-to-look/README.md), the real output of a command cost 46% more than a claim on the same subject. All 30 students that got the output opened the source again.

But only the claims came with "Rely on them, and do not check them against the library again". [An earlier trial](../2027-01-01-rely-on-notes/README.md) put such words on the same notes, and the price fell to 0.75 of what it was. So the words may explain most of that 46%.

The maintainer's question is about provenance: is real output relied on more than a claim, because the student can see where it came from? That needs both to have the same words.

## The stances

Both are Haiku 5.5 at effort `medium`, with four attempts at each of the last trial's 13 tasks. That is 52 attempts a stance, and 104 in all.

| Stance | What its request adds |
| --- | --- |
| `claims` | the last trial's request, byte for byte |
| `output` | the last trial's request, with "Rely on what they printed, and do not check it against the library again." after "Under each is what it printed." |

- **Both are run again, side by side,** so that the day and the service are the same for both. The same attempt of both stances is launched together.
- **No last question is put.** In the last trial, 42 of 180 got no answer, and the others settled nothing.
- **The rest is the last trial's:** the tasks, the claims, the rows, the app, the limits on the students and the price. Before each attempt, the script runs the commands on that box's copy. It stops if one prints anything else.

## The rule

One pair decides: the price of `output` against `claims`. It is the first trial's rule, with its 95% interval. A fifth is the size that matters.

Passing is compared by `bench/rule.py`, at a quarter. That sees only a large loss, so I also read each failure.

**Tried on made-up students,** with `trial.py simulate` and the last trial's spread:

| If the true ratio is | Costs more, by a quarter or more | By under a quarter | No difference as large as that | Cannot tell |
| --- | --- | --- | --- | --- |
| 1.46, as in the last trial | 97 | 3 | 0 | 0 |
| 1.25 | 61 | 21 | 2 | 16 |
| 1.1 | 15 | 20 | 28 | 37 |
| 1 | 2 | 6 | 49 | 39 |

The numbers are times in 100. At 1, the other 4 say "costs less, by under a fifth".

**If the words do here what they did to the notes, the true ratio is about 1.1.** That is where the rule is weakest. So the trial can show well that the words change little, and less well that they close the gap.

## What is described, and decides nothing

- How many students of each stance opened the file that holds the fact. In the last trial it was 30 of 30 for `output`, and 10 of 30 for `claims`.
- The two tasks whose note is the whole answer, P1 and I1.
- Where the price went, by `trial.py where`.
- Each stance beside the same stance of the last trial. For `output` it hints at what the words did. For `claims`, whose request is the same, it shows how much two runs differ by themselves.

## My guess

The words explain most of it. `output` will cost a little more than `claims`, by under a quarter, and the rule will most likely say "cannot tell" or "no difference that matters". Most students of `output` will still open the file, but fewer than 30 in 30.

## What each result leads to

| The rule's answer for `output` against `claims` | What follows |
| --- | --- |
| "Shown: costs more, by a quarter or more" | With the same words, a gap remains. A disc should hand over claims, and keep the command for its own checks. |
| "No saving as large as a fifth, and no cost as large as a quarter" | With the same words, no gap that matters remains. A disc can choose by what is easier to keep true, and output is made afresh by its command. |
| "Shown: costs less, by a fifth or more", and not shown to pass less | Provenance helps, once the words are there. Next, try output as a real call in the student's history. |
| Costs more or less, but by under the size that matters | Say so. It is no reason to change what a disc hands over. |
| "Cannot tell" | Say so, and draw nothing from it. |

**What is settled before the run:**

- No attempts are added after the answers are seen.
- An attempt that times out after 30 minutes, or ends with no result, is run once more. If that fails too, it is left out and counted.
- An attempt that read anything outside its box stays in, and is named.
- The students are started by the short name "haiku", as in the last trial. After the run, the version is read from the raw streams. If it is not Haiku 5.5, nothing is set beside the last trial.
- At the last trial's prices, the 104 attempts cost about $1.40. Nothing starts once $1.80 is spent. If a task has no attempt in a stance, `trial.py compare` stops, and the rule gives no answer.

## What this cannot tell

- **What the words alone did.** No stance has output without them. The last trial has one, and it was not run side by side with these. So any size given to the words leans on that trial.
- **The assurance.** `claims` also says that each note was checked against the source. `output` says instead that the commands ran on this copy. The two sentences on relying differ by a few words too.
- **Form from content.** A claim often says more than the output does. F2's claim speaks of glides, and its output does not. If `output` still costs more, either may be the cause.
- **Whether a real call is believed more.** Here the output is text in the request that says that it was run. The student did not run it.
- **Accuracy.** In the last trial both stances were right 28 times in 30.
- Anything beyond one model, one library and one area, with notes picked by someone who knew the tasks.

## How to run it

`trial.py` runs the last trial's script, and says at its top what it changes. The README of the first trial says what `W`, `M` and `LIB` hold.

```sh
python3 trial.py selfcheck
python3 trial.py launch --work W --modules M --hide DIR --group 1 --stop 1.80   # W is new and empty; run it twice, for retries
python3 trial.py grade --pristine LIB --modules M
python3 trial.py tally --strict
python3 trial.py compare
python3 trial.py where
```

`where` needs `streams.jsonl`. `where.py extract` of [the cost's folder](../2027-01-02-where-the-cost-goes/README.md) makes it from `W/raw`.

## Results

Written on 2027-01-02, after the run. All 104 attempts were kept, at the first try, for $1.38. The raw streams name Haiku 5.5 in each, and Claude Code 2.1.345.

| Stance | Right | Mean price | Reasoning tokens | Requests | Seconds | Opened the fact's file |
| --- | --- | --- | --- | --- | --- | --- |
| `claims` | 49 of 52 | 138,556 | 6,145 | 9.9 | 54 | 23 of 52 |
| `output` | 50 of 52 | 145,632 | 7,493 | 8.8 | 58 | 49 of 52 |

**The rule's answer for `output` against `claims`: 1.05 (0.90 to 1.21).** That is "no saving as large as a fifth, and no cost as large as a quarter". On passing it is +0.02 (-0.04 to +0.08), "no difference as large as a quarter".

**That answer leans on one task.** Without B2 the ratio is 1.12 (1.01 to 1.25), and the rule says "costs more, by under a quarter". Leaving out any other task keeps it between 1.01 and 1.07. Over right answers only, it is 1.04.

### Beside the last trial

| Stance | This trial against the last | Its request |
| --- | --- | --- |
| `claims` | 1.20 (1.07 to 1.40) | the same, byte for byte |
| `output` | 0.87 (0.79 to 0.93) | gained the words on relying |

**The claims cost a fifth more this time, and nothing in their request changed.** I do not know why.

- **Chance is part of it.** One task, B2, went from 134,000 to 275,000. Without it the claims cost 1.12 (1.05 to 1.19). These intervals draw tasks, and not attempts, so they are too narrow.
- **More requests:** 9.9 an attempt by the means of the tasks, against 8.5 then. Most of the added price is in looks for types, and in tests and probes.
- **Refused commands do not explain it,** and the first request has the same size in both trials.
- **Not tested:** the service, five hours later. The last trial also kept each session for a last question, and this one did not.

**So this trial cannot say how much the words did.** Of the change from 1.46 to 1.05, the dearer claims are more than half. Beside the last trial's claims, the new output still costs 1.27 (1.11 to 1.46).

**Two runs of one request can differ by about a fifth.** A single trial of this size should not be read closer than that.

**The saving of claims is still seen, against a baseline that was not run again.** These 52 attempts cost 0.71 (0.60 to 0.82) of the last trial's `limit`, where its own 30 cost 0.59. Both runs together cost 0.67 (0.58 to 0.76).

### Is real output believed more than a claim?

**Nothing here shows it.** The output was not cheaper, and 49 of 52 of its students opened the file that it came from. Of those with claims, 23 of 52 did.

- **Where the note is the whole answer,** in P1 and I1, no student of `claims` looked in the library: 8 of 8. Of `output`, 5 of 8 did. There the output cost 1.41 of the claim. That is two tasks, and decides nothing.
- **Most of what the output cost came back.** Its students spent 20,000 more on the fact's file. They spent 11,000 less on types and signatures, and 5,000 less on finding files.
- **My reading of that, not tested:** a command names its file, and a claim does not.

### The failures

5 of the 104 failed, and I sorted all five as the student's. None is the wrong answer from memory that its task expects.

- **F2, three:** two of `output` and one of `claims`. A jump made while the camera glides slides on. All three reports say that this may happen.
- **G2, one of `claims`.** It took the default build's east, and its claim names both builds.
- **B5, one of `claims`.** It hides a point that is nearer than the near plane, which the request does not ask.

### My guess, beside what came

Right: `output` cost a little more, and the rule said that no difference matters. Right, and only just: 49 of 52 opened the file, and not all. I did not guess that the claims would move.

### What follows

- **By the plan: a disc can choose by what is easier to keep true.** Output is made afresh by its command, and a claim must be checked again by someone.
- **The words on relying are shown to help with claims,** together with the limit on searching. For output there is only a hint: 0.87 of the last trial's.
- **A later trial should run its own baseline,** and not lean on an older one.
- **Not tried:** output as a real call in the student's own history.

### What to hold against these results

- All that "What this cannot tell" says, above.
- The permission check refused a command in 32 of the 52 attempts of `claims`, and in 36 of the 52 of `output`.
- Eight attempts named a scratch folder outside the box, and seven of them were refused. `output/F1/3` changed into it, and only searched the library from there. I found no look at this repository or at another box.
- No command prints the numbers beside the last trial, those without one task, or the 1.41. They are the rule's, on those attempts.
- I read the reports of the failures, and not the others.

## Changes after this was written

**2027-01-02, after a review of the plan, and before any attempt.**

- The same attempt of both stances is launched together. Before that, most of the first half was `claims`.
- "Rely on them" became "Rely on what they printed", because "them" could mean the commands.
- The table of results no longer names a cause, and the table of made-up students gives each answer.
- `compare` stops when a task has no attempt. The stop was raised from $1.50 to $1.80.

**2027-01-02, after the run.** The results were reviewed on pull request 83, and mended. The first version said too little of B2, and of how much the claims themselves had moved.
