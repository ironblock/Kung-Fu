# Which form of a note cuts the hunt: a claim, a command, or its output?

**The answer: claims that the student was told to rely on.** They cost 41% less than a limit on searching alone, and no large loss of right answers was seen. The trial cannot say whether the form of the note or those words did it. See [Results](#results).

Written by Claude Opus 5.6 on 2027-01-02, before any attempt. The maintainer approved 180 attempts by a Haiku model that day, at about $4 of list price, stopping at $5. Each later change is in "Changes after this was written", with its date.

## Why

Two trials came before this one. In [the first](../2026-12-31-cost-trial/README.md), notes did not make an answer cheaper. In [the second](../2027-01-01-rely-on-notes/README.md), the same notes did, once the student was told to rely on them and to search less.

That second trial had no stance that was told to search less and had no notes. So it could not say which of the two saved the cost.

[The streams of both](../2027-01-02-where-the-cost-goes/README.md) show where the cost goes. Looking up the fact that a note gives is between a tenth and a quarter. Other types and signatures are about a fifth.

The maintainer asked two things:

- Does a student doubt a note because it cannot see where the note came from? Then the output of a real command may be trusted where a claim is not.
- Is "how to look" a better note than "what is true"? A row of a `ley` glossary is such a note: a command, and the kind of thing that it shows.

## The stances

All are the same Haiku model at effort `medium`. Each stance makes 30 attempts: two at each of 11 tasks, and four at each of P1 and I1. In those two, the note is the whole answer.

| Stance | What its request adds, before the limit |
| --- | --- |
| `none` | nothing, and no limit: it is that of `package-a` in the first trial, word for word |
| `limit` | nothing |
| `claims` | the corrected notes that the task needs, where they come from, and "Rely on them, and do not check them against the library again." |
| `commands` | rows in the form of a glossary, each with a `run` and a `shows`, and "Run the ones that you need." |
| `output` | the same rows, each with what its command printed on that student's copy |
| `names` | the rows of `commands`, and rows for the types and signatures that the task needs |

The limit is one sentence: "Look in the library only for what you still need to know." The last trial's was "Look in the library only for what they do not say", which makes no sense without notes.

- **All of it is in the request.** In the last two trials, the notes were in a file that the student had to open.
- **`output` tells the truth.** Before each attempt, `trial.py` runs the commands on that box's copy. It stops if one prints anything but what the request says.
- **The notes are the corrected ones** from the disc, and differ from those of the last two trials. A1's is an older one, mended by hand. The disc's own can be read to say that no write to the camera's target is seen, which is false.
- **C4 is left out.** Its check asks for more than its request says.
- **The rest is the first trial's:** the app, the tools, the limits on the students and the price.

## The rows

I wrote 17 rows for the facts, in `rows/`, and 24 for names, in `names/`. They look for what the claims say. The `shows` of a row names a kind of thing, and not the answer.

- **I knew the answers when I wrote them.** A good pattern holds part of the answer: P1's holds `radius = pinch`. So this trial tests good rows, and not what it costs to write them.
- **They use `grep` and `sed`.** `ley check` reads them, and says "not checked", because it has no shape for `grep`. A glossary would use `rg` or `ast-grep`. In the last two trials no student used `rg`, and I do not know that their sandbox has it.
- **Some print a comment that states the fact.** That is so for G3 and I1, for example. A student who looks finds the same comment.
- **Rows for names print the makers' comments too.** For B2, B4, B5, G2 and K1, a comment states the fact. So `names` adds facts as well as names.

## The rule

The price and the ratio are those of the first trial, and so are the rule's five answers. A fifth is the size that matters. There are five pairs, so the interval holds 99% of the drawn ratios, and not 95%.

| Pair | What it asks |
| --- | --- |
| `commands` against `limit` | Does "how to look" cut the cost, beside the limit alone? |
| `output` against `claims` | Is output relied on more than a claim that the student is told to rely on? |
| `claims` against `limit` | Did the notes save, or only the limit? |
| `names` against `commands` | Do rows for names cut it further? |
| `limit` against `none` | What does the limit do alone? |

**A stance wins a pair** if the rule says that it costs less by a fifth or more. It must also not be shown to pass less.

Passing is compared by `bench/rule.py`, at a quarter and with its own 95% interval. That sees only a large loss. So I also read each failure.

**Tried on made-up students,** with `trial.py simulate`: a true saving of 30% is "shown" 96 times in 100, and one of 20% is 43 times. With no true difference, no saving of a fifth was shown in 300 trials.

## What each student did, and why

None of these decides a pair.

1. **The kind of each request,** by `where.py` of the last folder. Two files are added to those that hold a fact, as the rows for I1 and G2 read them. Nothing else in the sorts is changed.
2. **The rows.** Did the student run a command that it was given? Did it still open the file that holds the fact?
3. **One question after the answer is kept,** put to the same session. It asks what the student looked up although it had been told, or thought that it knew. What it says is its own account, and weak evidence. Its cost is not in the price.
4. **P1 and I1 alone.** If a student holds the whole answer and trusts it, it has nothing to look up. The price of each attempt is given.

## My guesses

1. `limit` against `none`: a saving, by under a fifth.
2. `claims` against `limit`: no saving as large as a fifth, or "cannot tell".
3. `output` against `claims`: the same.
4. `commands` against `limit`: "cannot tell". Most students run most of the rows.
5. `names` against `commands`: a little cheaper, and "cannot tell".
6. On P1 and I1, most students of `output` still open the file.

## What each result leads to

| Result | What follows |
| --- | --- |
| `output` beats `claims` | A note is handed over with its command and output. Next, try it as a real call in the student's history. |
| `commands` beats `limit` | A disc can hand over its rows. Next, compare rows that someone wrote without the tasks in view. |
| `limit` beats `none`, and `claims` against `limit` is "no saving as large as a fifth" | The saving of the last trial came from the limit. Say so in that README. The case for picking notes by task, in #72, is weak for cost. |
| `names` beats `commands` | A disc for a library may need rows for its names, and not only its surprises. The comments that came with them may have done it. |
| Each of the first four pairs is "no saving as large as a fifth" | For a student that can search, the form of a note matters little here. |
| "Cannot tell" | Say so, and draw nothing from it. |

**What is settled before the run:**

- No attempts are added after the answers are seen.
- An attempt that times out after 30 minutes, or ends with no result, is run once more. If that fails too, it is left out, and counted in the results by stance.
- An attempt that read anything outside its box stays in, and is named. If it read this repository, the answers are given without it as well.
- If group 2 does not run, the rule gives no answer, and the prices are only described.
- `trial.py compare` also gives each stance's mean price. Those beside `none` are described, and decide nothing but the last pair.

## The order

1. A fresh agent reviews this plan, the rows and the script.
2. `trial.py practice`: one student runs every row's command. If one is refused, or prints something else, nothing more runs until the maintainer has been asked. The limits are not loosened.
3. Group 1, 90 attempts. If it costs more than $2.50, stop and ask. Otherwise group 2.
   - No attempt starts once the whole has cost $4.90. That counts the last questions, and the attempts that are not kept.
4. Grade with the set's own checks. Read and sort every failure. Read every report, and the calls for a look outside the box.
5. `trial.py compare`, once.

## What it cannot tell

- **Each form comes with its own opening words.** `claims` is told not to check, and `output` is not. So `output` against `claims` compares two ways of handing a fact over, and not output alone.
- **Output in a request is not a real call in the student's history.** A student may read it as one more claim.
- **The permission check refused a command in most attempts of the last trial.** I expect that again. So the prices are not those of a student that keeps its shell.
- Anything beyond one small model, one library, one area and these 13 tasks.

## Results

Written on 2027-01-02, after the run. All 180 attempts were kept, at the first try. The run cost $3.01 with its last questions, and the practice $0.02. The records here add up to $2.91, because a last question that got no answer has no cost in its file.

**Claims with "Rely on them" won.** They cost 41% less than the limit alone. The real output of a command cost 46% more than a claim on the same subject. That is not a fair test of form, for the reasons in [Is it trust?](#is-it-trust)

Right answers were 27 to 29 of 30 in every stance.

| Stance | Right | Mean price | Reasoning tokens | Requests | Seconds |
| --- | --- | --- | --- | --- | --- |
| `none` | 28 of 30 | 214,477 | 10,023 | 13.8 | 92 |
| `limit` | 28 of 30 | 182,453 | 8,058 | 12.3 | 73 |
| `claims` | 28 of 30 | 104,716 | 4,328 | 7.7 | 42 |
| `commands` | 27 of 30 | 155,759 | 7,067 | 10.8 | 62 |
| `output` | 28 of 30 | 157,196 | 7,478 | 10.1 | 64 |
| `names` | 29 of 30 | 135,051 | 6,227 | 8.7 | 55 |

The seconds are means of the tasks' means. The other columns are means of all 30 attempts.

### The five pairs

| Pair | Ratio of prices, and 99% interval | The rule's answer |
| --- | --- | --- |
| `claims` against `limit` | 0.59 (0.48 to 0.70) | shown: costs less, by a fifth or more |
| `output` against `claims` | 1.46 (1.18 to 1.84) | shown: costs more, by a quarter or more |
| `commands` against `limit` | 0.85 (0.81 to 0.89) | costs less, by under a fifth |
| `names` against `commands` | 0.87 (0.74 to 1.00) | costs less, by under a fifth |
| `limit` against `none` | 0.85 (0.71 to 1.04) | cannot tell |

- **Only `claims` wins its pair.** `commands` and `names` each save something, and less than the size that matters.
- **On passing,** four pairs are "no difference as large as a quarter". `names` against `commands` is "cannot tell". The rule sees only large losses.
- **Beside `none`,** which decides nothing here, the ratios are 0.50 for `claims`, 0.63 for `names`, 0.72 for `commands` and 0.73 for `output`.

### Is it trust?

**This trial cannot say.** All 30 students of `output` opened the file that the output came from. Of those with claims, 10 of 30 did. Three things differ between the two, and any of them may be the cause.

- **The words.** Only the students of `claims` were told to rely on their notes, and not to check. In [the last trial](../2027-01-01-rely-on-notes) such words alone took the same notes to 0.75 of their price. If they do the same here, they explain 1.34 of the 1.46.
- **What is said.** A claim is a conclusion, and often says more than the output does. A1's claim says when a write shows, and its output is eight lines of code. F2's claim speaks of glides, and its output does not.
- **The form itself.** Printed lines may not be believed, or may not be enough.

**What the students of `output` say does not settle it.** 11 of 30 gave no answer to the last question, and I read the openings of the other 19. At least five say that the output had covered it and that they read the file anyway. Others say that they needed the code around the lines.

### When the note is the whole answer

In P1 and I1, no student of `claims` looked in the library: 8 of 8. All were right.

| Task | `none` | `limit` | `claims` | `output` |
| --- | --- | --- | --- | --- |
| P1 | 88,363 | 84,100 | 36,030 | 57,835 |
| I1 | 139,196 | 116,666 | 39,706 | 112,253 |

About 21,000 of each price of `claims` is the request and the harness, which every attempt pays. So for these two tasks the hunt is nearly gone. In `output`, all 8 students read the source again.

**That holds for these two tasks only.** Each asks a question that the note answers. On the other 11, which ask for code, all 22 students of `claims` still looked in the library. It was 49% of their price, against 62% for `limit`.

### Where the saving is

`claims` cost 80,000 less than `limit`, by the means of the tasks. Of that, by `trial.py where`:

- 22,000 is in the file that holds the fact
- 35,000 is in other looks for names, types and files
- 9,000 is in other library source
- 9,000 is in tests and probes that were not written

So a claim cut much more than the look for its own fact.

On the 11 tasks that ask for code, 18 of 22 students of `claims` ran a test. With the limit it was 20, and with nothing 22. All four of `claims` that did not had a command refused. Testing less does not explain the saving: without tests and runs, the ratio is 0.60.

### Did they run the rows?

Of 30 students, 26 ran every command of `commands`, and 26 every one of `names`. Of the other eight, six sent them joined in one shell command, and the permission check refused it. They then searched another way. Two did not try.

All 60 still opened the file that holds the fact.

### The failures

12 of the 180 failed, and each has a line in its `whose.txt`. I sorted all 12 as the student's.

- **G2, five:** two of `none`, and one each of `limit`, `claims` and `commands`. Each is right for the default build only. The claim names both builds, and its student took the default.
- **F2, four:** both of `commands` and both of `output`. A jump made while the camera glides slides on. Their rows do not show that. The claim does mention glides, and both students of `claims` passed.
- **B5, one of `names`.** It added a condition that the request does not have.
- **A3, one of `claims`.** It took the picture's shape from the page's size and not from the drawing's.
- **I1, one of `limit`.** It knew the answer, and wrote paragraphs where the request asks for one word.

None of the 12 is the wrong answer from memory that its task expects.

### My guesses, beside what came

1. Wrong: `limit` against `none` is "cannot tell".
2. Wrong: `claims` saved 41% beside `limit`.
3. Wrong: `output` cost more than `claims`.
4. Wrong on the price, and right that most students run most of the rows.
5. Right that `names` is a little cheaper. The rule could tell.
6. Right: on P1 and I1, all 8 students of `output` opened the file.

### What follows

**Of the table above, only "Cannot tell" applies,** to `limit` against `none`. I had not written what follows if claims win, because I did not expect it.

- **The case for picking notes by task, in #72, is stronger for cost.** It was on hold after the last trial. It now has two trials in which notes saved a fifth or more, both with the words on relying.
- **Why `claims` did better here than `rely` did in the last trial is not known.** That was 0.77 of `none`, and this is 0.50. The notes are now in the request, they were corrected, and the sentence on the limit changed.
- **Two things have not been tried:** output with the same words as claims, and claims with rows for names.

### What to hold against these results

- **The notes were picked by someone who knew the tasks.** A disc must pick them without that. This is the best case for a note.
- **A claim that is relied on has to be true.** The review found one in the disc that misled, for A1, before any student saw it.
- **42 of the 180 last questions got no answer.** The service refused them as asking for the model's reasoning. The raw streams say so, and the files here say only that no answer came.
- **Those 42 are uneven:** 15 of `none`, 11 of `output`, 6 of `limit`, 5 of `names`, 3 of `commands` and 2 of `claims`. What the others say is a model's own account.
- **Telling a student not to check has a cost.** `claims/G2/1` failed, and its report says that it skipped a check because it was told to. That check would not have caught the fault.
- **The ratios beside `none` are not printed by a command.** They are the means of the tasks' means, divided.
- **The permission check refused a command** in 18 to 24 of each stance's 30 attempts.
- **Five attempts named the harness's own scratch folder,** outside the box. Two wrote and ran a script of their own there: `none/K1/1` and `names/F1/2`. I found no look at this repository or at another box.
- **I read the reports of the failures and the openings of those of `claims`,** and searched the rest. The plan said that I would read every report.

## Changes after this was written

**2027-01-02, after the review of pull request 81, and before any attempt.**

- A1's claim was mended. The reviewer showed that it led to the answer that its check is built to fail.
- `commands` is set against `limit`, and no longer against `none`. Both hold the limit.
- "Cannot tell" no longer counts as "no".
- The script counts all spending, stops by itself, and removes every session that it made.
- The limit's sentence gained "to know". Three rows were reworded, and what was left open was settled.

**2027-01-02, after the practice run, and before any attempt.** Every command was allowed. The script had two faults, and both are mended.

- It called three right outputs wrong, over a line ending.
- It counted most spending twice. A resumed session gives a running total, which holds the attempt's own cost.

**2027-01-02, after the run.** The plan did not foresee that the service would refuse last questions. The results were reviewed on pull request 81, and mended. The first version gave the saving to the form of the note, and left the words for later.

**2027-01-02, from the raw streams.** The Haiku model was Haiku 5.5 in all 180 attempts, and Claude Code was at 2.1.345.

**2027-01-02, after [the next trial](../2027-01-02-rely-on-output/README.md).** It gave `output` the words on relying, and then output cost 1.05 of claims. It also ran the same claims again, and they cost 1.20 of what they cost here. Both runs of the claims together cost 0.67 (0.58 to 0.76) of `limit`. Only the 0.59 above was run side by side.
