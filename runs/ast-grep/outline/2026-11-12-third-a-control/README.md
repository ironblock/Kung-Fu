# 2026-11-12-third-a-control: the third study, round one, the control tasks

This was written before the run. The study is `../2026-11-12-third-a/STUDY.md`. The other half of the round is `../2026-11-12-third-a`: the two sets of tasks are kept apart, so a round is two runs.

- **What, for now.** The arm with none only: the four control tasks, T07 to T10 of the set `first`, in variants 0, 1, 2 and 3. Each try is one Haiku subject of the kind `bench-subject-closed`, with `task.md` and nothing else. It has no code and can run nothing.
- **Why this arm goes first.** The study fixes its size after one round of the arm with none, and before any other try. So these tries are scored as soon as they are kept. That is written in the study, and it is the one thing read before every try is kept.
- **These tries are the arm with none of round one.** They are not run again, and they are not left out, whatever they show.
- **What they are read for.** A control task that does not nearly always pass does not sit on the side of the split it was written for, and is told to the maintainer before the size is fixed. The output tokens of a try say what the study will cost.
- **The other arms** are set up and run after the maintainer fixes the size. This note is added to then.
- **What is kept, and what the test takes for granted:** as in `../2026-11-12-third-ceiling`.

## What came: the arm with none

Written after these 16 tries were kept, from `score.py` and from all 16 answers, each read with what the tool said.

**With nothing, 15 of 16 answers passed.** T07, T09 and T10 passed in all four variants, and T08 in three.

- **The one failure is the subject's, and it is one of form.** On T08 in variant 2 the rule is in single quotes and holds a single quote of its own, in its regex. In a shell that quote ends the quoting. Run by bash, the rule arrives broken and ast-grep refuses it. The fresh reader of this task had named this risk. The other three subjects on T08 wrote the quote as `\x27` or as `.`.
- **Every control task nearly always passes with nothing.** So each sits where it was written to sit. In the second study the same arm passed 47 of 48.
- **Fifteen answers were called unsure and one sure.** The one called sure passed, and so did fourteen of the fifteen called unsure.
- **What a try costs.** 40,384 output tokens for the 16 tries: 2,524 for a try on average.
- **Each subject was what it should be.** Every record names the kind `bench-subject-closed`. For 13 of the 16 the harness also wrote the list of tools, and each list is `Read`, `Write` and the hand-back. No record holds a sign that a subject left its directory. Each read 3,717 tokens before its request.

## The arms with a guide

Written on 2026-11-12, before any of these tries ran.

- **What.** Two arms on the four control tasks, in variants 0 to 3: 32 tries. Each try is one Haiku subject of the kind `bench-subject-closed`, with `task.md` and one file about `outline`: the official outline skill, or the facts guide. Neither file says anything about the commands these tasks ask for. Each is here as a placebo.
- **The order.** After the tries on the `outline` tasks: for each variant in turn, the four tasks in both arms.
- **Nothing here is scored until every round is kept**, but for what the note of `../2026-11-12-third-a` names.

## What came: every arm

Written on 2026-11-12, after every round of the study was kept. All 48 answers of this run were read with what the tool said.

| arm | T07 | T08 | T09 | T10 | of 16 |
|---|---|---|---|---|---|
| none | 4 | 3 | 4 | 4 | 15 |
| outline-skill | 4 | 4 | 4 | 4 | 16 |
| facts | 4 | 3 | 4 | 4 | 15 |

- **Two tries did not pass, both on T08.** With the facts, variant 3: the rule has `kind` and `regex` beside `id`, and no `rule:` to hold them. It is sorted as the subject's. With nothing, variant 2: a single quote inside the rule ends the shell's quoting. It was sorted as the subject's, above and here, and is now not known: the subject's hand-back says it meant an escape at that place, and the record keeps a call only after the harness has read it.
- **Neither failure has to do with `outline`.** No answer of this run has the word.
- **What the run cost.** 127,731 output tokens: 2,661 for a try.

*(Paths in this note were rewritten on 2026-12-01 by Claude Opus 5.5, for the move to discs: `design/move.tsv` maps each old path to its new one. At commit db4da51ff they read as first written.)*
