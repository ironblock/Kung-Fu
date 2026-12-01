# 2026-11-13-fourth-ceiling: the five `outline` tasks with a guide and the tool, by the stronger model

This was written before the run. The study is `../2026-11-13-fourth-a/STUDY.md`, and the round this is the ceiling of is `../2026-11-13-fourth-a`.

- **What.** The stronger model, as a subject of the kind `bench-subject`, on T01, T02, T03, T04 and T06 of the set `outline`, in variant 1, in two arms: ten tries. A subject gets `task.md`, the code under `src`, `bin/ast-grep`, and one file of the second guide about `outline`.

| arm | the file | characters | its SHA-256 sum begins |
|---|---|---|---|
| facts | `facts.md`, the facts in sentences | 1,099 | `1d7da27f` |
| rows | `rows.txt`, the same facts as `ley show` prints the ledger | 3,286 | `2d33731c` |

- **The arm with none has its ceiling already:** `../2026-11-13-third-shell-ceiling`, five of five, with the same request on the same day.
- **A fresh reader reads one request of this kind first.** A guide and the tool have not been handed to a subject together since the first study, and never with these tasks. What it found is told below, before any try.
- **Why.** A ceiling comes first: whether each task can be done as it is worded with exactly what the round's subjects are given.
- **What each outcome changes.** A task the ceiling fails with a guide is read. If the guide led the subject wrong, the guide is at fault, and that is told before the round and not mended: the guide is pinned. If the request, the wrapper or the grader is at fault, it is mended and that try is run again.
- **What it should cost,** guessed from the ceiling with nothing: about 3,800 output tokens a try, so about 38,000.

## What the fresh readers found, before any try

This too was written before the run. The whole of it is in the study, under "What the fresh readers found".

- **Two readers each did one task as a subject does,** one with the rows and one with the sentences, and checked the guide against the tool. Neither found a line that was untrue. They found lines that could not be read or that read two ways, a case that neither form told (`export * from` is a `module`), and that neither form said where its commands had run.
- **Both forms were mended, and the guide pinned a third time at `f660fa8`.** The sums above are that pinning's. The ten tries of this run were set up before it, with the files of the pinning before. They were made anew from the pinned files, and no request changed by a word: each `setup.json` now holds the sum of the file its subject is handed.
- **Two more readers, with no tool, each answered ten questions from one mended form alone.** Each got all ten right. Nothing more was mended.
- **Known before the run:** the path of a subject's directory names its arm, and the wrapper says that calls are written down. A command of the guide run as it stands prints an error and ends with status 0.

## What came, 2026-11-13

**Ten of ten pass.** Each subject called its answer sure. No try left its directory or changed the code, and each held the pinned file: `setup.json` names its sum.

| | facts | rows | none, from `../2026-11-13-third-shell-ceiling` |
|---|---|---|---|
| tries that pass | 5 of 5 | 5 of 5 | 5 of 5 |
| output tokens | 11,558 | 11,649 | 18,906 |
| calls to ast-grep on the task's code, and refused | 38, 0 | 40, 0 | 56, 2 |
| calls that ask what a row of the guide asks | 9 | 8 | 11 |
| read and written, growth for a try to its first right call | 13,294 | 14,061 | 14,698 |
| the same to its end | 15,719 | 16,459 | 19,512 |

- **The arm with none ran alone, earlier that day, and each arm is five tries in one variant.** So the last two lines are not a comparison by the study's rule. They are what a ceiling gives: with the sentences a try spent 0.90 of what a try with none spent before its first right call, and with the rows 0.96.
- **Every one of the ten read its guide first, and then asked for the whole code and for the tool's help.** Each did so in its second message, after the guide was read: `cat` of every file under `src`, and `ast-grep outline --help`. So with none of the ten did the guide stand in for the help or for the code.
- **No subject ran a command of the guide as it stands.** None named `demo`.
- **The rows cost about 800 tokens more to read than the sentences:** after its first message a subject with the rows had read and written 11,871 tokens, and one with the sentences 11,086.
- **Both answers to the sixth task keep the type `function` and add a `--match` on the word `function`.** That is what the third sentence, and the row about that type, say outright: an arrow function in a `const` that is not exported is a `function` too.
- **It cost 23,207 output tokens of the stronger model.** The guess was 38,000.

**What it changes.** Nothing in the round's set-up: each task can be done with either form of the guide. It gives a guess for the round, which is written in the round's note before any of its tries.

**Added after the check of the round, 2026-11-13.** Two things are true of these ten tries that this note did not say. The harness ran the stronger model at the effort it calls xhigh, and the round's Haiku subjects at medium. And each try's numbers hold about 2,700 tokens of the harness's own text, handed to the subject after its first message, as the round's do. Each try's steps are kept now in `lines.json`.

*(Paths in this note were rewritten on 2026-12-01 by Claude Opus 5.5, for the move to discs: `design/move.tsv` maps each old path to its new one. At commit db4da51ff they read as first written.)*
