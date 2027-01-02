# Which form of a note cuts the hunt: a claim, a command, or its output?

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
