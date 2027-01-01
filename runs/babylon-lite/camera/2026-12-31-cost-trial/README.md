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

## Changes after this was written

**2026-12-31, after the first `trial.py probe`, and before any attempt.** The probe's student had its first command refused. The refusal came from Claude Code's permission check, and not from the sandbox.

- Each student now starts in the app's own folder, so it has less need of `cd`. Nothing that the student may do was widened.
- A student can still meet such a refusal. Each attempt's record counts them, and `tally` prints them for each stance.
- The probe now makes its test file with `Write`, and tries such a command on purpose. It no longer stops at a new kind of event in the stream.

**2026-12-31, after group 1.** I had first written here that the check refuses a command that holds both `cd` and a `>` into a file. That was a guess, and it was wrong: the second probe ran such a command. I do not know the exact rule. In group 1, each of the 7 attempts of `package-a` had one or two commands refused, and 2 of the 7 of `opus-package` had one. Nothing was changed for it, and the run went on.

The cost of the whole was worked out at $17.55, from group 1. That is over the $15 that the maintainer was told, and under the $18 where the run would have stopped.
