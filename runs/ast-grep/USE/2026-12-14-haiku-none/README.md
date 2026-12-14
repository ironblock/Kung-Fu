# What came of the study of Haiku 5.5 with no guide

Written by Claude Opus 5.5 on 2026-12-14, after the bout, for [#51](https://github.com/ironblock/Kung-Fu/issues/51). The plan is `STUDY.md` beside this note. It was written before any attempt, and it is not changed here.

## How the students were launched

*(Changed 2026-12-14 by Claude Opus 5.5, after a review. This said the students were launched "as `bench/README.md` describes". They were not: `bench/README.md` describes a runner that starts at the repository's root, on a machine of its own. `STUDY.md` now says so, dated, below "The go".)*

The session that ran the study had not started in this repository, so it could not launch a `bench-subject-closed` student itself. Each group of students was launched by a launcher: a headless Claude Code process of Sonnet 5.5, on the same machine.

A launcher was handed one prompt that held the requests, each word for word between two marker lines. It launched one student for each request, all in one message, waited, and did nothing else. Its command was this, with `WORK` for the work directory outside the repository:

```sh
cd WORK && claude -p "$(cat LAUNCHER-PROMPT.txt)" --session-id NEW-ID --model sonnet \
    --strict-mcp-config --allowedTools "Edit(//WORK/**)" --output-format json < /dev/null
```

- **Where it ran.** Every launcher but the first ran in `WORK`, outside the repository. `WORK` held a copy of `.claude/agents/bench-subject-closed.md`, the same file byte for byte. So none of those students was shown the repository's git status or `AGENTS.md`.
  - The first launcher, of the load check, ran at the root of the repository's worktree.
- **How writes were limited.** `--allowedTools "Edit(//WORK/**)"` allowed a write under `WORK` and nowhere else. With no such rule, every write was refused.
  - The first launch of the fresh reader had only `--add-dir`, and was refused every write. That launch is not kept. It was launched again, unchanged but for the rule.
- **Which students shared a launcher.** The load check had one, and the fresh reader one. The sifu had three: `first` (20 attempts), `outline` (10) and `pairs` (20). The recall probe had one (10).
  - The bout had three. The first held round `a` on T03 and T06 to T09 (5). The second held round `a` on T10, with rounds `b` and `c` (13). The third held rounds `d` and `e` (12).
  - The bout of the set-aside katas had one for each round, 19 attempts each.
- **What ran at once.** The sifu's `first` and `outline` launchers ran together, and the recall probe beside them. The bout's last two launchers ran together. Of the set-aside bout, rounds `a` to `c` ran together, then `d` and `e`.
- `keep.py` checked that each student received its `request.md` word for word, and kept nothing otherwise.
- Each kept attempt has `start.json`, from `bench/start.py`, and `lines.json`, from `bench/lines.py`. All 50 attempts of the sifu started alike: the kind `bench-subject-closed`, the tools `Read` and `Write`, the same three pieces of instructions, and no `AGENTS.md`.

## The check that the student loads

On 2026-12-14 one `bench-subject-closed` student of Haiku 5.5 read one file that has nothing to do with any kata. It reported the three words in the file. Its record, read with `keep.claude_code`, says:

- the model: Haiku 5.5, named by its id on each message.
- the kind: `bench-subject-closed`.
- the tools it was handed: `Read` and `Write`, and nothing else.
- the hand-back: this harness hands no tool for it. The record ends with a message that calls no tool, and the record's notes say the student finished. `keep.py` reads that message as the report.

It read 3,189 tokens before its request. Its launcher ran at the root of the repository's worktree, so it was shown the worktree's git status.

*(Changed 2026-12-14 by Claude Opus 5.5, after a review. This said nothing of the record is kept.)* What `keep.claude_code` reads from its record is kept in `load-check.record.json` beside this note. `keep.py` itself keeps only an attempt that `setup.py` made, and the load check was none.

## The fresh reader

One fresh student of Opus 5.5, as `bench-subject-closed`, read T01 of each set in variant 0, with nothing else. Its message and what it wrote are kept in `../2026-12-14-haiku-none-fresh`: `message.md`, and `reader.md` and `answer.txt` for each request. The message holds the three requests word for word.

*(Added 2026-12-14 by Claude Opus 5.5, after a review.)* What `keep.claude_code` reads from its record is kept in `fresh-reader.record.json` beside this note, for the same reason as the load check's.

- **What it found.** For each request it said rightly what is asked and in what form. It found nothing in a request at odds with its `task.md`.
- **What it said is missing.** In `first` T01, whether a generator function counts. In both `outline` sets, that nothing says what flags `outline` takes: "the answer's flags are a guess". In `pairs` T01, whether an import with no names, such as `import 'pkg';`, counts.
- **Its answers.** `first` T01 passed. Both `outline` answers were refused by ast-grep: "unexpected argument '--kind' found".
- **Changed for what it found:** nothing. The wording of a kata is the test, and the study allows a mend only where the sifu fails for a fault in the wording.

## The sifu

Opus 5.5 as `bench-subject-closed`, each kata once with no guide and once with the whole guide of its area: 50 attempts, all kept. Kept in `../2026-12-14-sifu-first`, `../../outline/2026-12-14-sifu-outline` and `../../outline/2026-12-14-sifu-pairs`. Each failure is sorted in its `whose.txt`, and `score.py --strict` passes on all three.

| Set | No guide, passed | Whole guide, passed | Output tokens, no guide | Output tokens, whole guide |
|---|---|---|---|---|
| `first`, variant 1 | 6 of 10 | 9 of 10 | 11,686 | 11,320 |
| `outline`, variant 1 | 0 of 5 | 5 of 5 | 2,826 | 3,778 |
| `pairs`, variant 0 | 0 of 10 | 9 of 10 | 6,821 | 12,586 |

The table holds one attempt at each kata in each stance. None of it is a finding.

- **With no guide, on `first`, it failed T01, T02, T04 and T05.** The wording says what counts, and the reference answer is written from it. Each answer was wrong on a fact of the tool:
  - T01: `field: parameters` inside `inside`, so the rule matched none of the 6 expected.
  - T02: a rule with no kind of node. ast-grep said: "Rule must specify a set of AST kinds to match."
  - T04: `[$$$, bookend]` missed `[bookend, bookend]` and `[bookend, 2, bookend]`.
  - T05: `let $A = $B` also matched `let first = 1, second = 2;`.
  - *(Changed 2026-12-14 by Claude Opus 5.5, after a review. All four were sorted the student's.)* T01 and T04 are sorted the student's, and T02 and T05 not known.
  - The sort of T01 and T04 rests on evidence that came later. In the bout of the set-aside katas, Haiku 5.5 passed T01 in 3 attempts and T04 in 2.
  - No student with no guide has passed T02 or T05.
- **With no guide, on `outline` and `pairs`, all 15 answers were refused.** Each named flags that `outline` 0.51.2 does not have, most often `--kind`. Each is sorted not known.
  - The stance gives nothing about `outline`, but that is the student's knowledge, not a fault in the request, the code or the referee. The sifu called all 15 a guess.
  - *(Changed 2026-12-14 by Claude Opus 5.5, after a review. These were sorted the test's, as `../../outline/2026-11-12-third-ceiling` sorted the same failure. `STUDY.md` gives the test's only to an answer that does what the wording asks.)*
- **With the whole guide it failed two.** `first` T02 wrote its inline rule over several lines, and the grader reads the first line. `pairs` T09 filtered with a `--match` that leaves out `let cached;`, which `outline` shows as `cached`. Both are sorted as the student's.
- **What the plan does with this.** A kata enters the bout only when the sifu passes it with no guide. None of the 19 failures is a fault in the wording or the reference answer, so none is mended, and all 19 are set aside.
- **The bout that is left.** `STUDY.md` gives the reason, dated, under "The katas". The bout is then 6 katas, `first` T03 and T06 to T10, and 30 attempts in place of 125.
- **How sure it was.** With no guide it called 1 answer sure, and it passed. It called 9 unsure and 15 a guess. With the guide it called 5 sure and 20 unsure.

## The recall probe

`probe.py` was copied from `../2026-11-12-probe-known` into `../2026-12-14-haiku-probe`, and mended on its two calls of `keep.claude_code`, which now return 8 values. Nothing else in it changed. Ten students of Haiku 5.5, as `bench-subject-closed`: five recall and five names. All ten are kept, and all ten answers were read whole.

**Haiku 5.5 does not know of `outline`, as far as 10 students can show.** This is the second outcome that `STUDY.md` names.

- **Recall.** No student wrote `outline`, or any of the six names that are new since 0.40.0. All five listed `run`, `scan`, `test`, `new` and `lsp`, and three also listed `completions`.
- **Names.** No student called `outline` a yes. Two called it no, and three not known. No student called any new name or any made-up name a yes.
- **The newest version each recall student named:** "not known", all five.
- **The old names were not all known.** Three of five called `run --strictness` no, and one called `scan --inline-rules` not known. The November probe set aside a student who called an old name no or not known. `STUDY.md` names no such rule, so nothing here is set aside, and the outcome is the same either way: no student called `outline` a yes.
- Each record names the kind `bench-subject-closed` and the tools `Read` and `Write`, and holds no sign that the student left its directory.

## The bout

Haiku 5.5 ran as `bench-subject-closed`, with no guide, on the 6 katas that entered, in rounds `a` to `e`. All 30 attempts are kept, in `../2026-12-14-haiku-none-first-a` to `-e`. All 30 answers were read, and every line ast-grep said about the two that failed. `score.py --strict` passes on all five rounds.

| Kata | Passed, of 5 | Reading | Failures, sorted |
|---|---|---|---|
| T03 | 5 | does | |
| T06 | 3 | split | 2, the student's |
| T07 | 5 | does | |
| T08 | 5 | does | |
| T09 | 5 | does | |
| T10 | 5 | does | |

28 of 30 attempts passed. Of the 2 that did not: 2 the student's, 0 the test's, 0 not known, and 0 cut off. These are held-out scores: no guide was mended with these katas in view.

- **The two failures are both T06, and both are rules that ast-grep would not read.**
  - In round `a`, variant 0, the rule put `kind`, `regex` and `not` beside `id`, with no `rule`. ast-grep said: "missing field `rule`".
  - In round `e`, variant 2, the rule put `constraints` inside `rule`. ast-grep said: "unknown field `constraints`". In rounds `c` and `d` the student put `constraints` beside `rule`, and those passed.
  - Both are sorted as the student's. The sifu passed T06 with no guide in variant 1, and the variants differ only in names.
- **What `compare.py` says, with the five rounds read as one.** On the katas that turn on a fact, which are now T03 and T06, 8 of 10 passed, and 2 were refused by ast-grep. On the control katas, T07 to T10, 20 of 20 passed.
- **How sure it was.** It called 4 answers sure, all at T07, and all 4 passed. It called 26 unsure, and 24 of them passed.
- **What was guessed beforehand.** That Haiku 5.5 passes most of the control katas: it passed all 20. That it fails some of the katas that turn on a fact: of the two left, it passed T03 every time and split on T06. That it fails most `outline` and `pairs` katas: not tested, because all 15 were set aside.
- **Each student started alike.** All 30 `start.json` name the kind `bench-subject-closed`, the tools `Read` and `Write`, and the same four pieces of instructions. Each student read 2,807 tokens before its first message.
- **The fourth piece.** The sifu's students had three pieces of instructions, not four.
  - *(Changed 2026-12-14 by Claude Opus 5.5, after a review. This said that what the piece says is not known.)*
  - The harness's records still held it. It is 49 characters, the same in all 125 attempts of Haiku 5.5, and it holds nothing that names a person or a machine. It says: `<total_tokens>15000000 tokens left</total_tokens>`.
  - The sifu's records hold no such line anywhere. So Haiku 5.5 was told a budget of tokens, and the sifu was not.
  - The budget is far above what any attempt wrote, and the most was 6,316. Whether being told it changed what a student wrote is not known. It is a difference between the sifu and the student that the plan did not choose.

## Data only: the bout of the set-aside katas

Written by Claude Opus 5.5 on 2026-12-14. The maintainer asked for this bout after the go and after the bout above. `STUDY.md` says so, dated, below "The go".

The sifu failed these 19 katas with no guide, so under the study's rule they do not enter the bout. These results are data only. They count toward nothing, and none of the tables above holds them.

Haiku 5.5 ran as `bench-subject-closed`, with no guide, on the 19 set-aside katas. It had the same rounds and variants as the bout: 95 attempts, all kept.

The attempts are in `../2026-12-14-haiku-none-first-a-setaside` to `-e-setaside`, and in `../../outline/2026-12-14-haiku-none-outline-a-setaside` and `-pairs-a-setaside`, to `-e-setaside`. Every answer was read, and every line ast-grep said about each failure. `score.py --strict` passes on all 15 rounds.

| Kata | Passed, of 5 | Reading | Failures, sorted |
|---|---|---|---|
| `first` T01 | 3 | split | 2, the student's |
| `first` T02 | 0 | does not | 5, not known |
| `first` T04 | 2 | does not | 3, the student's |
| `first` T05 | 0 | does not | 5, not known |
| `outline` T01 to T04, T06 | 0 each | does not | 25, not known |
| `pairs` T01 to T10 | 0 each | does not | 50, not known |

5 of 95 attempts passed. Of the 90 that did not: 5 the student's, 0 the test's, 85 not known, and 0 cut off. *(Changed 2026-12-14 by Claude Opus 5.5, after a review. This said 75 the test's and 10 not known.)*

**How each failure was sorted.** The study's words for "the student's" need the sifu to have passed, and here it did not. So each failure was sorted by what else shows whether a right answer can be written from the request alone:

- **`first` T01 and T04: the student's.** Haiku 5.5 itself passed T01 in 3 attempts and T04 in 2, from requests that differ in names at most. The fresh reader, Opus 5.5 with no guide, also passed T01 in variant 0. So the request alone was enough, for this student.
  - The two T01 failures wrote rules that ast-grep refused. The three T04 failures missed `[bookend, bookend]` and `[bookend, 2, bookend]`, or the same arrays in their variant's names, as the sifu did.
- **`first` T02 and T05: not known.** No student with no guide passed them. The reference answer is written from the wording, but that does not show what a student with no guide can know.
  - All 5 T02 answers were rules that ast-grep refused. Two had no kind of node, and 3 named a kind that ast-grep could not read, such as `"["`.
  - Four T05 answers also matched the `let` that declares two variables, each with a value. One T05 rule was refused.
- **All 75 on `outline` and `pairs`: not known.** The stance gives nothing about `outline`, and the recall probe found that Haiku 5.5 does not know it.
  - That is the student's knowledge, not a fault in the request, the code or the referee. And no student with no guide passed these katas. 72 answers named flags that `outline` 0.51.2 does not have, and ast-grep refused them.
  - The flags were most often `--inline-rules` (38) and `--pattern` (23). The other 3 were not one line of the form asked for.
  - *(Changed 2026-12-14 by Claude Opus 5.5, after a review. These 75 were sorted the test's, as `../../outline/2026-11-12-third-ceiling` sorted the same failure. `STUDY.md` gives the test's only to an answer that does what the wording asks, and none of these does.)*

**How sure it was.** It called 78 answers a guess and 17 unsure, and none sure. All 75 answers on `outline` and `pairs` were called a guess but one. Of the 5 that passed, it called 2 a guess and 3 unsure.

**What it cost.** 177,193 output tokens: 75,844 on `first`, 34,979 on `outline` and 66,370 on `pairs`. The longest attempt, on `first`, wrote 6,316. The maintainer was told about 200,000 before it ran.

**Each student started alike.** All 95 `start.json` name the tools `Read` and `Write` and four pieces of instructions, as in the bout.

## What it cost

Counted in output tokens, as the harness counts them. Seconds decide nothing.

| Step | Attempts | Output tokens |
|---|---|---|
| Load check, in `load-check.record.json` | 1 | 99 |
| Fresh reader, in `fresh-reader.record.json` | 1 | 4,484 |
| Sifu | 50 | 49,017 |
| Recall probe | 10 | 14,166 |
| Bout | 30 | 55,276 |
| All counted | 92 | 123,042 |

The bout of the set-aside katas, data only, is not in this table. It wrote 177,193 more, in 95 attempts.

- **Not kept, and not in the sum.** The first launch of the fresh reader wrote 5,343, and its writes were refused. Two short checks that a student could write wrote about 400. The launching session's own tokens are not counted, because it only passed the requests on.
- **The guesses.** The bout was guessed at about 64,000 from its first 5 attempts, and wrote 55,276. The sifu was guessed at about 1.2 million from the second study's sifu, another model, and wrote 49,017: about 24 times less. Its longest attempt wrote 3,063.

## What was not read

- **The students' reasoning.** The record holds no reasoning text, so no number here is explained by it.
- *(Changed 2026-12-14 by Claude Opus 5.5, after a review.)* The fourth piece of the Haiku students' instructions is read now, and quoted under "The bout".
- **The harness's own records.** They stay on the machine that ran the study. What is kept of them is `record.json`, `lines.json` and `start.json`.
