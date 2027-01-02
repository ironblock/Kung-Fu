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

| Stance | What its request adds |
| --- | --- |
| `none` | nothing: it is that of `package-a` in the first trial, word for word |
| `limit` | the limit: "Look in the library only for what you still need." |
| `claims` | the corrected notes that the task needs, the words "Rely on them, and do not check them against the library again", and the limit |
| `commands` | rows in the form of a glossary, each with a `run` and a `shows`, and the limit |
| `output` | the same rows, each with what its command printed on that student's copy, and the limit |
| `names` | the rows of `commands`, rows for the types and signatures that the task needs, and the limit |

- **All of it is in the request.** In the last two trials, the notes were in a file that the student had to open.
- **`output` tells the truth.** Before each attempt, `trial.py` runs the commands on that box's copy. It stops if one prints anything but what the request says.
- **The notes are the corrected ones** from the disc. They differ from those of the last two trials.
- **C4 is left out.** Its check asks for more than its request says.
- **The rest is the first trial's:** the app, the tools, the limits on the students and the price.

## The rows

I wrote 17 rows for the facts, in `rows/`, and 24 for names, in `names/`. They look for what the claims say. No `shows` states the answer.

- **I knew the answers when I wrote them.** A good pattern holds part of the answer. So this trial tests good rows, and not what it costs to write them.
- **They use `grep` and `sed`.** `ley check` reads them, and says "not checked", because it has no shape for `grep`. A glossary would use `rg` or `ast-grep`. In the last two trials no student used `rg`, and I do not know that their sandbox has it.
- **Some print a comment that states the fact.** That is so for G3 and I1, for example. A student who looks finds the same comment.

## The rule

The price and the ratio are those of the first trial, and so are the rule's five answers. A fifth is the size that matters. There are five pairs, so the interval holds 99% of the drawn ratios, and not 95%.

| Pair | What it asks |
| --- | --- |
| `commands` against `none` | Does "how to look" cut the cost? |
| `output` against `claims` | Is output relied on more than a claim that the student is told to rely on? |
| `claims` against `limit` | Did the notes save, or only the limit? |
| `names` against `commands` | Do rows for names cut it further? |
| `limit` against `none` | What does the limit do alone? |

**A stance wins a pair** if the rule says that it costs less by a fifth or more. It must also not be shown to pass less. Passing is compared by `bench/rule.py`, at a quarter and with its own 95% interval. That sees only a large loss. So I also read each failure.

**Tried on made-up students,** with `trial.py simulate`: a true saving of 30% is "shown" 96 times in 100, and one of 20% is 43 times. With no true difference, no saving of a fifth was shown in 300 trials.

## What each student did, and why

None of these decides a pair.

1. **The kind of each request,** by `where.py` of the last folder. Its sorts are not changed after the run.
2. **The rows.** Did the student run a command that it was given? Did it still open the file that holds the fact?
3. **One question after the answer is kept,** put to the same session. It asks what the student looked up although it had been told, or thought that it knew. What it says is its own account, and weak evidence. Its cost is not in the price.
4. **P1 and I1 alone.** If a student holds the whole answer and trusts it, it has nothing to look up. The price of each attempt is given.

## My guesses

1. `limit` against `none`: a saving, by under a fifth.
2. `claims` against `limit`: no saving as large as a fifth, or "cannot tell".
3. `output` against `claims`: the same.
4. `commands` against `none`: a saving, by under a fifth. Most students run most of the rows.
5. `names` against `commands`: a little cheaper, and "cannot tell".
6. On P1 and I1, most students of `output` still open the file.

## What each result leads to

| Result | What follows |
| --- | --- |
| `output` beats `claims` | A note is handed over with its command and output. Next, try it as a real call in the student's history. |
| `commands` beats `none` | A disc can hand over its rows. Next, compare rows that someone wrote without the tasks in view. |
| `limit` beats `none`, and `claims` does not beat `limit` | The saving of the last trial came from the limit. Say so in that README. The case for picking notes by task, in #72, is weak for cost. |
| `names` beats `commands` | A disc for a library needs rows for its names, and not only its surprises. |
| No pair is shown | For a student that can search, the form of a note matters little here. |

No attempts are added after the answers are seen.

## The order

1. A fresh agent reviews this plan, the rows and the script.
2. `trial.py practice`: one student runs every row's command. If one is refused, or prints something else, nothing more runs until the maintainer has been asked. The limits are not loosened.
3. Group 1, 90 attempts. If it costs more than $2.50, stop and ask. Otherwise group 2.
4. Grade with the set's own checks. Read and sort every failure. Read every report, and the calls for a look outside the box.
5. `trial.py compare`, once.

## What it cannot tell

- **Each form comes with its own opening words.** `claims` is told not to check, and `output` is not. So `output` against `claims` compares two ways of handing a fact over, and not output alone.
- **Output in a request is not a real call in the student's history.** A student may read it as one more claim.
- **The permission check refused a command in most attempts of the last trial.** I expect that again. So the prices are not those of a student that keeps its shell.
- Anything beyond one small model, one library, one area and these 13 tasks.
