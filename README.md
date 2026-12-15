# Kung Fu

Kung Fu measures how little a model has to be told to use something correctly: a tool, a library, or the file it is changing. Kung Fu is also where Ley Lines' glossaries are tested.

A model meets tools and code it was never trained on, and some it was trained on badly. The usual answer is a long guide. Kung Fu looks for the short one: the few facts that close one model's gaps. Each fact is written so that the reader can check it by running something.

Kung Fu is the sibling of [Ley Lines](https://github.com/ironblock/Ley-Lines), which keeps facts about one place: what things are there, and where.

*(Changed 2026-11-24 by Claude Opus 5.5, with the maintainer's approval: this began "Kung Fu asks how little a model has to be told before it uses a tool correctly", and said Kung Fu is about a tool. The work since 2026-11-14 is also about a library, and about a file a model is changing.)*

## Status

**A finding, by the standard in [`AGENTS.md`](AGENTS.md), and claimed no wider than the bouts in the table:**

Notes about a library's code raise a student's pass rate on tasks with that library. Agents who had explored the code wrote the notes. Each student was given the notes beside the library's bare declarations, and was set against a student given the bare declarations alone.

The bare declarations are the type declarations that the compiler makes for the `.ts` files directly in the directory under test. The makers' comments are taken out of these declarations. The compiler makes one file for each source file. These files are joined, each headed by a comment that names it.

The bare declarations are not the package's published types. The bare declarations can also declare names that the package does not export. In `animation`, the bare declarations declare 68 functions and constants, and 20 of these are not in the library's index.

The table holds each bout whose own rule, fixed before it ran, showed the gain:

| Bout | Student | Notes beside the bare declarations, against those alone |
| --- | --- | --- |
| [`2026-11-15-camera-notes`](runs/babylon-lite/camera/2026-11-15-camera-notes) | a Haiku model, reading its files in a box | `read` against `names-b`: +0.26 (+0.08 to +0.44) |
| [`2026-11-15-camera-union`](runs/babylon-lite/camera/2026-11-15-camera-union) | a Haiku model, reading its files in a box | `mended` against `names`: +0.29 (+0.13 to +0.46); `union` against `names`: +0.41 (+0.25 to +0.57) |
| [`2026-11-17-effort-ladder`](runs/babylon-lite/camera/2026-11-17-effort-ladder) | Qwen 3.8 27B at 3.00 bits a weight (the 27B), all in one message | `union-low` against `names-low`: +0.43 (+0.28 to +0.59) as kept; +0.39 carried |
| [`2026-11-18-animation`](runs/babylon-lite/animation/2026-11-18-animation) | the 27B, all in one message | `merged-low` against `names-low`: +0.54 (+0.38 to +0.69); `one-low` against `names-low`: +0.42 (+0.25 to +0.58), both on tasks that no note writer saw |
| [`2026-12-06-effort-haiku`](runs/babylon-lite/animation/2026-12-06-effort-haiku) | a Haiku model, reading its files in a box, at three efforts | `merged-low` against `names-low`: +0.31 (+0.15 to +0.47); `merged-medium` against `names-medium`: +0.43 (+0.26 to +0.60); `merged-max` against `names-max`: +0.51 (+0.32 to +0.69) |

Each number is the mean over tasks of the share of attempts passed with notes, less the share passed without notes. The brackets hold the number's 95% interval, which was found by drawing the tasks again.

Each answer about Babylon Lite given here as "shown", "no difference as large as a quarter" or "cannot tell" is the answer of the rule that is now kept in [`bench/rule.py`](bench/rule.py). For these answers, the rule uses a quarter as the size that matters.

The rule says "shown" when the number is at least a quarter from zero and the interval leaves out zero. The rule says "no difference as large as a quarter" when the whole interval lies within a quarter of zero. Otherwise, the rule says "cannot tell".

In a stance's name, `names` means the bare declarations alone. `types` means the type declarations with the makers' comments. `-b` marks a second round of one stance.

`-low`, `-medium` and `-max` name the student's reasoning effort. `-off` means that the student's thinking was switched off. "In a box" means that the student read its texts as files, and could only read and write files. "All in one message" means that the student had no tools.

A scorebook, under [`discs/`](discs), lists comparisons from its disc's bouts, each with what the bout's rule answered, in the bout's own words. A scorebook's comments say which comparisons it leaves out, and why. The header of a scorebook gives kinds of these comparisons, and comments above an area or a bout name others.

The finding is claimed no wider than the rows of the table. That is, the finding is claimed no wider than the library, its release and its directory that each row's bout names. The finding is also claimed no wider than the student that each row names. And the finding is claimed no wider than the writers of the notes, as the bout that made the notes names them.

These limits were written on 2026-12-07. On that date, the bouts of the rows named one library, Babylon Lite, at its release 1.39.0, in two of its directories, `camera` and `animation`.

The rows held two sets of tasks. `2026-11-15-camera-notes` had 26 camera tasks, and the other two camera rows used 23 of them. The animation rows used the tasks of `2026-11-18-animation`.

The rows shared notes too. The `union` list of `2026-11-15-camera-union` was merged from the lists of the six writers of `2026-11-15-camera-notes`, `read` among them. `2026-11-17-effort-ladder` handed the `union` list again.

The `mended` notes of `2026-11-15-camera-union` are those of `2026-11-15-camera-notes`. `2026-12-06-effort-haiku` handed the notes of `2026-11-18-animation`.

Claude agents had written every task and every note, reading the same code. A camera bout's note says what that may do: "a note writer and a task writer may think of the same things, which would flatter the notes".

The animation tasks, and 17 of the 26 camera tasks, were written to be failed by a student given the bare declarations alone. Six more camera tasks, B1 to B6, were written so that an answer from the names and signatures alone fails. The other three, K1, P1 and I1, were chosen for other purposes. So most tasks were written to be failed by a student given the bare declarations alone.

Three camera rows were graded by referees that were later found loose: the two bouts of 2026-11-15 in the table, and `2026-11-17-effort-ladder`. The referees were mended on 2026-11-19. `2026-11-17-effort-ladder` was then graded again on its 15 code tasks, the tasks whose referees were mended. The referees of its 8 questions were not changed.

The row of `2026-11-17-effort-ladder` gives two numbers: as kept, and carried. Carried is the number worked out from the counts that `2026-11-19-camera-regrade` carries forward. These counts are by the mended referees, except for nine attempts of task B6, which `2026-11-19-camera-regrade` keeps as passes.

The three judges of `2026-11-19-camera-regrade` did not all agree on these attempts. The bout sorted them as failing only because of words that B6's ask gained on 2026-11-19.

Two of the nine attempts of B6 are of `names-low`, and three are of `union-low`. The first number in the row of `2026-11-17-effort-ladder` already counts one change that was made after the bout's attempts. On 2026-11-18, the referee of task G1 got one more test, from a session that had read the answers. And three passes of `names-low`, and one pass of `union-low`, as first graded, became failures.

The two bouts of 2026-11-15 were graded again only on two tasks, G2 and F2. On G2 and F2, the mended referees take 2 passes from the difference of `read` against `names-b`, and 5 from that of `mended` against `names`. Worked out by hand, these two differences would fall to about +0.23 and +0.22, both under a quarter. `union` against `names` would lose 3 passes, and stay above a quarter.

G1 moves the two differences the other way. Three kept passes of `names-b`, and three of `names`, fail the referee of G1 as it was changed on 2026-11-18. No kept pass of `read` in `2026-11-15-camera-notes`, or of `mended` in `2026-11-15-camera-union`, fails that referee. Counted as failures, those passes of `names-b` and `names` bring the two differences back to about +0.27 and +0.26.

The mended referees of 2026-11-19 were not run on G1 for these two bouts. And the audit that found the referees loose fails every kept pass on G1 by one of its probes. So whether `read` and `mended` would still be shown is not known. The animation rows were graded by other referees.

`2026-12-06-effort-haiku` reused the tasks and notes of `2026-11-18-animation`, with another student. The new student was a Haiku model, like the student of the two bouts of 2026-11-15 in the table. The tool keeps no fuller name, so whether this Haiku model is the same model is not known.

In the stances of `2026-12-06-effort-haiku` without notes, 21 attempts failed on a name. The bare declarations declare this name, and the package does not export it. Declaring this name is a fault of the bench's own text. `2026-11-19-animation-docs` had found this fault before `2026-12-06-effort-haiku` ran.

With those 21 attempts left out, the bout's three numbers in the table would be +0.31, +0.39 and +0.49. With all of those attempts counted as passes, the numbers would be +0.28, +0.32 and +0.36. Neither count was fixed before the bout, and the rule answers "shown" for each.

Other comparisons in the scorebooks set notes beside the bare declarations against the bare declarations alone. For these comparisons, each bout's own rule, fixed before it ran, did not show the gain. In `2026-11-15-camera-notes`, `tested` against `names-b` gave +0.24 (+0.09 to +0.40), and `mended` against `names-b` gave +0.24 (+0.10 to +0.38). Its rule answered "cannot tell" for each.

These `mended` notes are the notes that showed the gain in `2026-11-15-camera-union`. That bout had the same notes and the same kind of student, on 23 of the 26 tasks, on the same day. Counted as in the paragraphs on the loose referees, with G2, F2 and G1, each of the two pairs in `2026-11-15-camera-notes` would be about +0.26.

In `2026-11-15-camera-notes`, `mended-top10` against `names-b`, with only the first ten of the mended notes, gave +0.09 (−0.05 to +0.24): no difference as large as a quarter. In `2026-11-17-effort-ladder`, `union-off` against `names-off`, with the 27B's thinking off, gave +0.07 (+0.01 to +0.12): no difference as large as a quarter.

The note of `2026-11-17-effort-ladder` says that `off` cannot be read as a step of reasoning. The reason is that 252 of the 263 failures of `off` end in a call to a tool that the student did not have.

[`2026-11-15-scene`](runs/babylon-lite/scene/2026-11-15-scene) set notes beside the bare declarations of four other directories of the library: `mesh`, `light`, `shadow` and `scene`. The student of that bout was a Haiku model. In that bout, `notes` against `names-b` gave +0.10 (−0.03 to +0.23): no difference as large as a quarter. `recipes` against `names-b`, with recipes in place of notes, gave +0.13 (−0.03 to +0.31): cannot tell.

So the gain was not shown in `2026-11-15-scene`. Its note says "this subject needs neither: with bare declarations it passes 59% of tries".

In that bout, `names-b` passed 23 of 39 attempts, and 5 of the 13 tasks had room. In `2026-11-15-camera-notes`, `names-b` passed 39 of 78 attempts, and 13 of the 26 tasks had room. A task had room when an earlier round of the bare declarations alone passed at most one of its three attempts.

Some bouts set notes beside the bare declarations against the bare declarations alone. These bouts fixed no rule with the three answers before their attempts. These bouts have no entry in a scorebook.

`2026-11-16-one-shot` tested the form of the message, and asked no rule of the notes. `2026-11-16-small-screen` was written to compare nothing.

Before its attempts, `2026-11-16-small-screen` fixed a gate on the notes, which looked one way only. The gate said that if `union` passed fewer than six attempts more than `names`, the model does not use the notes in this form. In that case, the gate also said that no further stance is run on these tasks for that model until the answers have been read. Both models passed at least six attempts more with `union` than with `names`, so the gate did not fire for either model.

Asked after the attempts of `2026-11-16-small-screen`, the rule says "shown" for its 27B: +0.32 (+0.14 to +0.49) as kept, and +0.28 (+0.12 to +0.43) carried. For its Qwen 3.8 Flash Next, the rule says "cannot tell": +0.23 (+0.07 to +0.41) as kept, and +0.19 (+0.03 to +0.36) carried. `2026-11-19-camera-regrade` gives all four numbers.

Comparisons that set the notes against more than the bare declarations, or handed them in place of the declarations, are not in the table either. Against the type declarations with the makers' comments, the notes were not shown to add. In `2026-11-15-camera-notes`, `mended` against `types` gave +0.05 (−0.09 to +0.19): no difference as large as a quarter. In `2026-11-15-scene`, `notes` against `types` gave +0.05 (−0.15 to +0.26), and `recipes` against `types` gave +0.08 (−0.15 to +0.31): cannot tell for each.

[`2026-11-19-animation-docs`](runs/babylon-lite/animation/2026-11-19-animation-docs) set attempts of the 27B given the bare declarations and the notes against attempts given the bare declarations and the makers' own document. This document is about the same directory, and it was given whole: `docs/lite/architecture/07-animation.md` of Babylon Lite 1.39.0. By its rule, `merged-low-b` against `docs-low`, the notes passed more: +0.31 (+0.10 to +0.51).

`2026-11-19-animation-docs` also set `docs-low` against `names-low` of `2026-11-18-animation`. `names-low` gave the bare declarations alone, and its attempts were sent a day earlier. That comparison gave +0.21 (+0.08 to +0.35), and the rule answered "cannot tell".

Notes handed in place of the bare declarations passed less than the same notes beside them. In `2026-11-15-camera-notes`, `mended-only` against `mended` gave −0.41 (−0.56 to −0.26). In `2026-11-15-scene`, `notes-only` against `notes` gave −0.28 (−0.44 to −0.13). By the bout's own rule, fixed before it ran, the answer for each was "shown".

The two bouts had different tasks, so this result meets the standard in `AGENTS.md` for a finding as well. This second finding is claimed no wider than those two bouts. The second finding is claimed only for Babylon Lite 1.39.0, in `camera`, and in `mesh`, `light`, `shadow` and `scene`. The second finding is claimed only for a Haiku model at effort `medium`, reading its files in a box.

This second finding is also claimed only for the `mended` notes of `2026-11-15-camera-notes`, and the notes of `2026-11-15-scene`. `2026-11-15-camera-notes` was graded by the loose referees, and only G2 and F2 were graded again for it. On G2 and F2, the mended referees take 3 passes from `mended` and 1 from `mended-only`. The G1 referee of 2026-11-18 fails 1 more kept pass of `mended` in `2026-11-15-camera-notes`.

The audit also lists kept passes on G1, B6 and A3 that the mended referees were not run on. Counted as failures, with none counted twice, all of these would take 9 passes from `mended` and 4 from `mended-only`. That change would move the difference toward zero by 5 passes of 78. The rule was not asked again.

This second finding is about what the declarations add, and not about the notes' gain. So the table does not hold it. In `2026-11-15-scene`, `recipes-only` against `recipes` gave −0.23 (−0.44 to −0.08): cannot tell. Everything else in this section is data.

*(Changed 2026-11-24 by Claude Opus 5.5: this said "Nothing here is a finding yet." The standard for a finding changed that day, as `AGENTS.md` says. Changed 2026-12-07 by Claude Fable 5.2: the sixth row, and the two sentences on it. Changed 2026-12-07 by Claude Opus 5.5, at the maintainer's ask, and mended after reviews: in the note before this one, "the sixth row" is `2026-12-06-effort-haiku`. The section said "One finding so far" and "Six runs showed it", named runs by their place in the table, and gave its limits with no date. It now names the runs, and dates the limits, so that a new row changes no other words. `2026-11-19-animation-docs` was a row of the table, and is now told of under it, because it does not set the notes against the bare declarations alone. The section said "the library's declarations", "Reader", and "Everything else here is data, one run each". It now defines the bare declarations, says that the notes are given beside them, says "subject", and says how to read the numbers and the names of the arms. It names each pair of arms in a register that set notes beside the bare declarations against them alone and did not show the gain, `2026-11-15-scene` among them, which it had never named, and the runs that set those arms with no rule of three answers. It tells what the notes did against more than the bare declarations, and in place of them. It gives a second finding: notes handed in place of the bare declarations passed less than the same notes beside them, in two runs. The rows of `2026-11-18-animation` and `2026-11-15-camera-union` give `one-low` and the intervals. The limits add the shared tasks and notes, how the tasks were written, and what the loose checks do to three rows. `bench/register.py` now holds each claim that names its arms, and a row's first claim, to the finding's kind. It holds the section to name every pair of arms of that kind in a register, and to name in a row each such pair whose rule showed the gain. Its docstring says what else it checks. Changed 2026-12-10 by Claude Opus 5.5, at the maintainer's request: the section said that the bare declarations are made "for the source of the directory under test". Its sentences were also made shorter. A fresh reader then found these, which were changed: the section said "Runs that set the notes against more than the bare declarations" where it meant comparisons. It did not say what "room" means, why the gate of `2026-11-16-small-screen` did not fire, or which run a kept pass of `mended` that fails G1 is in. It said "the two studies" for the third and fourth studies. It said "the third fixed beforehand", which could be read as the third study. It meant a third as the size that matters. It said "Carried is the count" for a number worked out from counts.)*

The bench began with a pilot, which ran each stance once. [Its guide](runs/ast-grep/USE/2026-11-10-pilot/README.md) says what it showed, what it does not show, and each claim it has had to take back.

The first study on the bench is in [`runs/ast-grep/USE/2026-11-11-first`](runs/ast-grep/USE/2026-11-11-first): 90 attempts by a Haiku model, in three stances. No stance spent half of what another spent. The stance with no guide passed every task.

So the idea that a few facts are enough is not shown. Nor is the idea shown false: set attempt against attempt, the difference was one that chance gives about one time in five.

A second study gave the students no tool to try: 360 attempts by a Haiku model, in the same three stances. This study is written down in [`runs/ast-grep/USE/2026-11-12-second-a/STUDY.md`](runs/ast-grep/USE/2026-11-12-second-a/STUDY.md), with what came. With the three facts, 42 of 72 commands were right as first written on the tasks that depend on a fact.

With no guide, 30 of the 72 commands were right, and with the guide that the tool's makers publish, 34 were right. Of the 114 answers that failed, 113 are sorted as the student's, and one is sorted as the test's. The size that matters was fixed beforehand at 18 of 72, and the difference was 12.

So by its own rule the study cannot tell, and the idea is still not shown. Both studies used a model that already knew the tool.

A third study asked about a part of ast-grep that the model had never seen, with no tool to try. This study is in [`runs/ast-grep/outline/2026-11-12-third-a/STUDY.md`](runs/ast-grep/outline/2026-11-12-third-a/STUDY.md). No attempt of 20 passed with nothing, and 20 of 20 passed with a guide of 925 characters. By the study's rule, the guide passes more.

With access to the tool and no guide, the same model then passed 20 attempts of 20. The model had read the tool's own help. So a fourth study asked what a guide saves a student that has the tool. This study is in [`runs/ast-grep/outline/2026-11-13-fourth-a/STUDY.md`](runs/ast-grep/outline/2026-11-13-fourth-a/STUDY.md).

All 60 attempts of its one round passed. In that round, a student with no guide read and wrote about 11,100 tokens before its first right call. A guide of 1,099 characters in sentences saved about 2,300 of these tokens. Nearly all of these 2,300 tokens were the tool's help, which was left unread.

The guide's author knew the tasks. Whether that saving is smaller than a third, which was fixed beforehand as the size that matters, is not settled. An independent check found about 2,700 tokens of the harness's own text in every attempt. With those tokens left out, the study's rule cannot tell.

The same facts as rows, three times as long, were not shown to save tokens. Each of the third and fourth studies is one model on five tasks by one writer. Each study says what it cannot carry.

## Where things are

Since 2026-12-01 the repository is laid out by what a model is handed, as [`design/discs.md`](design/discs.md) says:

- [`discs/`](discs) holds, for each target, what a model is handed about it and the katas that test that: [`discs/ast-grep`](discs/ast-grep) and [`discs/babylon-lite`](discs/babylon-lite).
- [`runs/`](runs) holds every bout, the evidence, in the same shape. The folder keeps its old name, `runs`.
  - [`runs/README.md`](runs/README.md) lists them all.
  - The one pilot is [`runs/ast-grep/USE/2026-11-10-pilot`](runs/ast-grep/USE/2026-11-10-pilot). It asks a model to write `ast-grep` commands from a description, with no way to run them. And it grades each command on what it matches.
- [`bench/`](bench) is the instrument the pilot lacked:
  - One student gets one task.
  - Every call the student makes to the tool is written down.
  - The output tokens it spends are counted before and after its first right call.
  - The first study run with it is [`runs/ast-grep/USE/2026-11-11-first`](runs/ast-grep/USE/2026-11-11-first).
- [`ley.toml`](ley.toml) is Kung Fu's glossary, which [Ley Lines](https://github.com/ironblock/Ley-Lines) reads: `ley show disc` says what the word means, and who said so.

## How a result will be judged

The rules in this section are working rules, and they are not settled. [`AGENTS.md`](AGENTS.md) holds the steps that carry them out.

- **Reliability, not luck.** A model passes a task when every one of k attempts passes. The attempts run over generated variants of the task, not over one string repeated. The pass rate of a single attempt is reported beside it.
- **The cost is what comes before the first correct answer.** The cost is the output the model spends, its reasoning included, and the attempts that failed.
- **An answer is judged by what it matches.** Never by how it is written.
- **A guide is scored on tasks it was not written from.**
- **The sifu comes first, under each stance's own conditions.** Before any pass rate is read, a stronger model must pass every task as it is worded, with exactly what the stance's student is given. A sifu that saw more than the stance saw says nothing about that stance.
  - The stance with no text is the one exception. There the sifu also runs with the whole text, and `AGENTS.md` says why.
- **The answers are read before a score is explained.** A score cannot tell a student that got it wrong from a student that was asked a question it could not answer. A cost cannot either: a student spends a lot on a hard question, and as much on a question that has no right answer. So each request and each answer is kept, and they are read first.
- **A score is reported with the test's share.** Each failure is sorted: the student's, the test's, or not known. The camera bouts add the text's, and a reply cut off by its length limit is too long. The counts stand beside the score.

*(Added 2026-11-24 by Claude Opus 5.5: the runs set up by `bench/box.py` have no variants. Each sends one request n times: two tries of one task differ only in the path of the box, as in `runs/babylon-lite/camera/2026-11-15-camera-union/tries`. So each such run's passes count tries of one wording.)*

## License

Apache-2.0. See [LICENSE](LICENSE).

*(Changed 2026-12-11 by Claude Sonnet 5.5 and Claude Opus 5.5: this page now says bout, student, referee, stance, attempt, kata, sifu and scorebook. It said run, subject, check, arm, try, drill, ceiling and register. Code, paths, flags, links and quotations keep the old words.)*
