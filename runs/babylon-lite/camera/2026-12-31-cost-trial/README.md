# Do notes make a right answer cheaper, when the student can search the library?

Written by Claude Opus 5.6 on 2026-12-31, before any attempt. The maintainer said go that day, for 112 attempts by a Haiku model and 28 by an Opus model, at about $15 of list price. Each later change is in "Changes after this was written", with its date.

## Why

Students that can search a library often get there without notes. In [`2026-11-15-reader`](../2026-11-15-reader/README.md), all 147 attempts passed. On 2026-12-31 the maintainer pointed out that getting there has a price. A reasoning model may reason longer, and read more files, while it hunts for the answer.

That bout measured cost too, and its guides made an attempt cost more. But it was a weak test of this point:

- The request said that nothing had checked the notes.
- For most tasks, the guide did not name the fact that decides the answer.

So this trial gives a student the installed package, a shell and search. Do notes that hold the needed facts make a right answer cheaper?

## The stances

Each student gets an app with Babylon Lite 1.39.0 installed from npm, as its makers publish it. It has a shell, `Read`, `Write`, `Edit`, `Glob` and `Grep`. It can run code and tests. It has no network.

| Stance | Besides the package | Student | Attempts |
| --- | --- | --- | --- |
| `package-a`, `package-b` | nothing: one stance, run twice | Haiku, effort `medium` | 28 each |
| `list` | the 78 camera notes of `2026-11-15-camera-union`, 15,260 bytes | Haiku, effort `medium` | 28 |
| `picked` | only the one to four of those notes that the task needs | Haiku, effort `medium` | 28 |
| `opus-package` | nothing | Opus, effort `high` | 14 |
| `opus-picked` | as `picked` | Opus, effort `high` | 14 |

- **The request** is `request.md`. It tells the student that the package is installed, and where. With notes, it adds four sentences: what the notes are, how they were checked, and "Read them first."
- **What the request says of the notes is true of each text.** Another agent checked each note against the code. In the whole list, 57 of 78 texts come from a note with a passing test. In the picked lists, 23 of 27 do.
- **The Opus model was Opus 5.5.** *(Added 2027-01-02 by Claude Opus 5.6: the plan did not name a version. The raw streams of all 28 attempts name Opus 5.5.)*
- **The Opus stances do two jobs.** They are the sifu for `package` and `picked`. They are also a first look at a stronger student. 14 attempts a side is data, not a finding.
- **`list` has no sifu of its own.** `AGENTS.md` asks for one under each stance. `list` holds all that `picked` holds, so I left it out to save about $6.

## The tasks

14 of the 26 camera tasks: A1, A3, B1, B2, B4, B5, C4, F1, F2, G2, G3, I1, K1 and P1.

- On 2026-11-15, judges gave a verdict on each text for each task: does the text state everything that a right answer needs? For the merged list, the verdict was "all" on 16 tasks.
- C1 and C2 are left out. Every student that held the merged list failed them.
- `picked` holds the notes that those judges named for the task. `trial.py notes` writes them to `picked/`.

**So these tasks suit the notes.** The result is near the best that these notes can do, and not what they do on a task picked at random.

## What is measured

**The price of an attempt** is the main measure. It counts new input as 1, a write to the cache as 2, a read from the cache as 0.1, and output as 5. Those are the ratios of the list prices in the kept records of 2026-11-15.

Output includes reasoning. The notes' own text is inside the price, each time that it is read.

The first request counts as written whole. Otherwise an attempt would be cheaper because it came soon after another.

These stand beside the price, and no rule decides on them:

- right answers, and the price of each
- output, and how much of it is reasoning
- requests, searches, reads, and library files named
- how much text came back

## The rule

The task is the unit. For each task, take the mean price of each stance's attempts. The ratio is the sum over the tasks for the first stance, over the same sum for the second. The tasks are drawn again 10,000 times for a 95% interval.

| The rule says | When |
| --- | --- |
| shown: costs less, by a fifth or more | the ratio is 0.8 or less, and the interval lies below 1 |
| costs less, by under a fifth | the interval lies below 1 |
| no saving as large as a fifth, and no cost as large as a quarter | the interval lies between 0.8 and 1.25 |
| costs more, by under a quarter | the interval lies above 1 |
| shown: costs more, by a quarter or more | the ratio is 1.25 or more, and the interval lies above 1 |
| cannot tell | anything else |

- **The pairs:**
  - `list`, and `picked`, each against the two package rounds together
  - `picked` against `list`
  - `opus-picked` against `opus-package`
- **If the rule tells `package-a` from `package-b`,** no other answer counts.
- **Passing** is compared by `bench/rule.py`, at a quarter. A stance that costs less and passes less, by that rule, has saved by failing, and is told so.
- **The same ratio over right answers only** stands beside each answer. It does not replace it.

**Tried on made-up students** with `trial.py simulate`, which takes the spread of `2026-11-15-reader`. A true saving of 30% is "shown" 98 times in 100. A true saving of 20% is "shown" 44 times in 100, and is called a smaller saving 53 times.

With no true difference, the rule still names a small one 13 times in 100. So "under a fifth" and "under a quarter" are weak answers.

## My guesses

1. The two package rounds are not told apart.
2. `list` costs more than `package`, by under a quarter.
3. `picked` costs less than `package`, by 10% to 20%. The rule calls it a smaller saving, or finds none.
4. `opus-picked` saves a larger share than `picked`.
5. `package` is right in 24 or more of 28 attempts, in each round.

## What each result leads to

| Result | What follows |
| --- | --- |
| Neither list saves a fifth | Most of #72 is not worth building. The notes are for students that cannot search, or that get the answer wrong. |
| Only `picked` saves a fifth | Work on how to pick notes for a task, as #76 asks. |
| `list` saves a fifth too | Build #72, and run a full bout. |

## The order

1. `trial.py probe`, one student with no kata: does the shell stay in its box?
2. Group 1: 14 attempts, 7 of `package-a` and 7 of `opus-package`. They give the cost of the rest. If the whole would go well past $15, the run stops and the maintainer is asked.
3. Group 2: the other 126, in an order shuffled by a fixed seed.
4. Grade with the set's own checks, on the library's source at release 1.39.0. Read every failure, and sort it. Read the calls for a sign that a student looked outside its box.
5. `trial.py compare`, once.

## What the test takes for granted

- **The package behaves as the source does on these tasks.** On 2026-12-31 each code task's reference answer passed its check on the package, but for one test of G2. That test swaps a file of the source for another, which the package does not have.
- **The student cannot see the answers.** They are in this repository, on the same disk. The harness's sandbox keeps the student's shell from reading the repository and the home directory, from writing outside the box, and from the network. The path of a box names no stance and no task.
- **The judges picked the right notes.** I read their picks for P1 and I1 against the needed facts, and not the rest.
- **The request is clear.** A Sonnet agent read the request of `picked` on B1. It found nothing essential missing, and no contradiction. This repository's `AGENTS.md` was in its context, so it was not quite a fresh reader.

## What it cannot show

- Anything beyond one library and one area, on tasks where a fact decides the answer.
- What a note costs in a long session, which reads it again at every request.
- How to pick the right notes without knowing the answer. Judges had matched these to the tasks.
- What a student reasoned. The records count reasoning, and do not hold its text.

## How to run it again

```sh
python3 trial.py selfcheck && python3 trial.py notes && python3 trial.py setup
mkdir M && cp runner/package*.json M/ && (cd M && npm ci --ignore-scripts)
python3 trial.py probe  --work W --modules M/node_modules --hide REPOSITORY
python3 trial.py launch --work W --modules M/node_modules --hide REPOSITORY --group 1
python3 trial.py launch --work W --modules M/node_modules --hide REPOSITORY --group 2
python3 trial.py grade  --pristine LIBRARY --modules RUNNER
python3 trial.py tally --strict && python3 trial.py compare
```

`LIBRARY` is Babylon Lite's repository at commit `2dddc888f6695e433ab29ae5918bee221375d86f`. `RUNNER` holds the packages of `discs/babylon-lite/camera/1.39/drills/camera/checks/runner-package.json`.

## What came

Written on 2027-01-01, and mended the same day after a review: one record was wrong. "Changes after this was written" says what moved. All 140 attempts were kept, for $17.47 at list price, probes included.

**Neither list of notes saved a fifth.** A Haiku student with the package, a shell and search paid about the same with notes and without. This was under a permission check that refused a command in 90 of the 112 Haiku attempts.

| Pair | Ratio of price | The rule says |
| --- | --- | --- |
| `package-a` against `package-b` | 1.01 (0.90 to 1.14) | no saving as large as a fifth, and no cost as large as a quarter |
| `list` against `package` | 1.07 (0.97 to 1.19) | the same |
| `picked` against `package` | 1.02 (0.88 to 1.16) | the same |
| `picked` against `list` | 0.95 (0.88 to 1.02) | the same |
| `opus-picked` against `opus-package` | 0.93 (0.87 to 0.99) | costs less, by under a fifth |

Over right answers only, each ratio moves by 0.01 or less. With any one task left out, no interval of `list` or `picked` against `package` goes below 0.85.

**The Opus row is weak.** With no true difference, the rule names a small one 13 times in 100. Over right answers only, its interval reaches 1.01. It also reaches 1 or more with any one of several tasks left out, such as G3.

The price counts a read from the cache as 0.1 of new input. For this Opus model, the dollars show 0.05. With that, its ratio is still 0.94 (0.88 to 0.99).

| Stance | Right | Price | Output | Reasoning | Requests | Library files named | Refused |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `package-a` | 25 of 28 | 232,035 | 18,208 | 11,076 | 14.8 | 6.8 | 1.0 |
| `package-b` | 26 of 28 | 228,941 | 17,508 | 10,762 | 15.1 | 7.7 | 0.8 |
| `list` | 25 of 28 | 247,603 | 19,439 | 12,592 | 13.9 | 7.4 | 0.8 |
| `picked` | 25 of 28 | 234,949 | 19,654 | 13,221 | 13.5 | 8.7 | 0.8 |
| `opus-package` | 13 of 14 | 164,828 | 9,451 | 3,194 | 13.2 | 8.1 | 0.6 |
| `opus-picked` | 13 of 14 | 153,139 | 9,387 | 3,349 | 13.1 | 9.3 | 0.5 |

Each number is a mean for one attempt. In the stances with notes, the file of notes itself adds up to 0.3 to the library files named. No pair differs in passing by a quarter.

**The notes did not replace the reading.** Students with notes named about as many library files as students without, and reasoned no less. For `picked` against `package`, reasoning is 1.21 (1.01 to 1.41). No rule decides on that.

I read what each of the 70 reports with notes says of them. In 46 of 56 from Haiku, the student says that it held notes against the library or a test. A second reader found four of these open to dispute. In 11 of 14 from Opus it says so too.

Such a student paid for the notes and for the search.

That may explain the result, but it is not shown. No stance told its students to rely on the notes.

### My guesses, beside what came

1. The two package rounds are not told apart. **Right.**
2. `list` costs more, by under a quarter. **Not shown.** The ratio is 1.07, and the interval holds 1.
3. `picked` costs less, by 10% to 20%. **Wrong.** It costs as much, at 1.02. I did write that the rule might find no saving.
4. `opus-picked` saves a larger share than `picked`. **Not shown.** `opus-picked` saves 7% and `picked` saves nothing, but the Opus row is weak.
5. `package` is right in 24 or more of 28, in each round. **Right.** 25 and 26.

### The failures

13 of the 140 failed, and each has a line in its `whose.txt`.

- **C4, all 10 attempts, in every stance.** Eight are the test's, and two are the students', which used an easing of their own.
  - The request asks for the library's easing and for "no jump". That easing, over a whole turn, starts with a step of 0.66 rad. The check allows 0.5, and the request does not say so.
  - Two facts speak against that sort. Haiku with the same list passed C4 in all 3 attempts of `2026-11-15-camera-union`. And both Opus attempts failed it here, so C4 has no pass by the sifu.
- **F2, one each of `package-a` and `picked`.** The students'. A jump made soon after a key is let go slides on past the new place. This sort is a close call: in `2026-11-19-camera-regrade`, one judge of three held that the check asks for more than the request.
- **B5, one of `list`.** The student's. It added a condition that the request does not have.

C4 failed alike with notes and without, so it does not bear on the answer. Its request needs a mend before the next use.

### What weakens this

- **Refused commands.** Claude Code's permission check refused a command in 90 of the 112 Haiku attempts, and in 14 of the 28 Opus ones. Some were as plain as a type check followed by `echo`.
  - After the last refusal, 75 Haiku attempts never used the shell again: 35 of 56 without notes, and 40 of 56 with.
  - For 25 of those 75, the refused command was the last call of all. For the other 50, work went on without a shell.
  - So the prices are not those of a student left alone. Only 22 of the 112 had no refusal, too few to compare.
- **The request invites checking.** It says that most of the notes are backed by a passing test. The app holds no such tests, and several students went to look for them. For `picked` it speaks of "notes" where the file often holds one, and students remarked on that too.
- **One note can be read two ways.** On A1, the note says that a new target does not mark the camera dirty, "nor do writes to it". Three students read "it" as the target that the library made, and called the note wrong. A fourth said that it holds only for the new one.
- **One reader.** I wrote the plan, sorted the failures and read the reports.

I searched the calls for paths outside the box.

- One student wrote a scratch file in its own temporary folder.
- Another, `picked/B2/2`, searched the whole disk for test files. The search ran out of time, and showed it nothing.
- None reached this repository.

### What follows

The table written before the run gives the answer: **most of #72 is not worth building**. That holds for saving cost, with a student that can search, under these refusals. By the same table, notes like these are for students that cannot search, or that get the answer wrong without them.

This says nothing of long sessions, of tasks where the search is long, or of notes that a student is told to rely on.

## Changes after this was written

**2026-12-31, after the first `trial.py probe`, and before any attempt.** The probe's student had its first command refused. The refusal came from Claude Code's permission check, and not from the sandbox.

- Each student now starts in the app's own folder, so it has less need of `cd`. Nothing that the student may do was widened.
- A student can still meet such a refusal. Each attempt's record counts them, and `tally` prints them for each stance.
- The probe now makes its test file with `Write`, and tries such a command on purpose. It no longer stops at a new kind of event in the stream.

**2026-12-31, after group 1.** I had first written here that the check refuses a command that holds both `cd` and a `>` into a file. That was a guess, and it was wrong: the second probe ran such a command. I do not know the exact rule.

In group 1, each of the 7 attempts of `package-a` had one or two commands refused, and 2 of the 7 of `opus-package` had one. Nothing was changed for it, and the run went on.

The cost of the whole was worked out at $17.55, from group 1. That is over the $15 that the maintainer was told, and under $18. Past that I would have asked the maintainer.

The plan gives no such number. The script was told to stop group 2 at $20 in all.

**2027-01-01, after the review of pull request 78.** The record of `picked/B2/2` held the tokens of its second turn only. That turn began when a background command of the student ended. The raw stream gives both turns.

- **What was mended:** the record's tokens and its price, from 21,717 to 451,048. The record keeps the old numbers. `trial.py` now adds up every turn. No other stream of the 140 holds two turns.
- **What moved:** I ran `compare` a second time, on the mended record. `picked` against `package` went from 0.95 (0.82 to 1.10) to 1.02. `picked` against `list` went from 0.89 (0.80 to 0.97), "costs less, by under a fifth", to 0.95.
- **The report:** `report.txt` of that attempt is the one from the second turn. `report-first-turn.txt` holds the first.
- **Not explained:** `package-a/A3/1` cost a fifth more in dollars than its tokens give. Its stream has one turn, and agrees with its record.

**2027-01-02.** [`2027-01-01-rely-on-notes`](../2027-01-01-rely-on-notes/README.md) ran `picked` again, beside a stance that was told to rely on the same notes. That stance cost 23% less than no notes. It was also told to search less, and the trial cannot say which of the two saved. So "What follows" here holds only for students that are not told so.

**2027-01-02, from the raw streams.** The students were started by a short name, so this plan names no version. The streams do:

- Haiku 5.5 in all 112 attempts
- Opus 5.5 in all 28
- Claude Code 2.1.345 in all 140
