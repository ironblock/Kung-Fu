# What Haiku 5.5 knows of ast-grep, with no guide

Written by Claude Opus 5.5 on 2026-12-14, before any attempt, and mended the same day after a review, for [#51](https://github.com/ironblock/Kung-Fu/issues/51). The maintainer's go is written at the end, with its date. After the go, only three things are added above it, each with its date. They are the reason a kata is set aside, a mend of a kata, and the guess of the cost.

## The question

Which of the 25 ast-grep katas does Haiku 5.5 pass with no guide, when it can run nothing? And does it know that `ast-grep outline` exists?

## Why

[#52](https://github.com/ironblock/Kung-Fu/issues/52) writes the first syllabus: the techniques that Haiku 5.5 must be taught, and the ones it needs no lesson for. This bout gives that syllabus its `none` column. [#48](https://github.com/ironblock/Kung-Fu/issues/48) settles the rule that reads the column. This bout fixes only how a kata is read by itself.

The November bouts used "a Haiku model", in the scorebook's words. That Haiku model is not this one, so the results of those bouts are not reused.

## What runs, in order

1. **A check that the student loads.** One `bench-subject-closed` student of Haiku 5.5 reads one file that has nothing to do with any kata. Its record must name the model, and the tools `Read` and `Write` and nothing else, apart from the hand-back.
2. **A fresh reader.** One fresh student of the stronger model reads one request of each set, with nothing else. For each request, it says what is asked, in what form, and what is missing. It also does the kata once.
3. **The sifu.** The stronger model is Claude Opus 5.5, as `bench-subject-closed`. It runs each kata once with no guide, and once with the whole guide of its area: 50 attempts. It uses variant 1 of the `first` and `outline` sets, and variant 0 of the `pairs` set, which has only that variant.
   - The guide for `USE` is `discs/ast-grep/USE/0.51/items/facts/facts.md`.
   - The guide for `outline` is `discs/ast-grep/outline/0.51/items/outline2/facts.md`.
4. **The recall probe.** `probe.py` from `runs/ast-grep/USE/2026-11-12-probe-known` is copied into its own bout and run on Haiku 5.5, with 5 recall subjects and 5 names subjects.
   - The copy is mended on two lines, and on nothing else. Its two calls of `claude_code` in `bench/keep.py` unpack 8 values, where the November copy unpacks 7.
   - The function has returned 8 since `added` was put in after November, so the November copy's `keep` stops with an error. The questions and the requests do not change.
5. **The bout.** Haiku 5.5 as `bench-subject-closed`, with no guide, 5 attempts at each kata: 125 attempts.

## The katas

| Set | Katas | Count |
|---|---|---|
| `discs/ast-grep/USE/0.51/drills/first` | T01 to T10 | 10 |
| `discs/ast-grep/outline/0.51/drills/outline` | T01 to T04, and T06 | 5 |
| `discs/ast-grep/outline/0.51/drills/pairs` | T01 to T10 | 10 |

T05 of the `outline` set was taken out in the third study, because it turns on a thing that no guide holds.

The `first` and `outline` sets have 4 variants of each kata. The `pairs` set has one variant, variant 0, because its katas name no names that change.

`bench/setup.py` sets up one attempt for each bout, stance, kata and variant. So the 5 attempts are 5 rounds, `a` to `e`, and each round is a bout of its own:

| Round | `first` and `outline` | `pairs` |
|---|---|---|
| a | variant 0 | variant 0 |
| b | variant 1 | variant 0 |
| c | variant 2 | variant 0 |
| d | variant 3 | variant 0 |
| e | variant 0 for an odd kata number, variant 2 for an even one | variant 0 |

The 5 attempts at a `pairs` kata are 5 attempts at one request. `bench/compare.py` reads several rounds as one bout.

*(Added 2026-12-14 by Claude Opus 5.5, after the sifu: the katas set aside.)* With no guide the sifu failed 19 of the 25 katas. Each of the 19 was read. In none of them is the fault in the wording or in the reference answer, so none is mended, and all 19 are set aside:

- **`first` T01, T02, T04 and T05.** The wording says what counts, and the reference answer is written from it. Each answer was wrong on a fact of the tool: a `field` put inside `inside`, a rule with no kind of node, how `$$$` matches before a name that comes twice, and how a pattern matches a statement that declares two variables.
- **`outline` T01 to T04 and T06, and `pairs` T01 to T10.** With no guide the sifu did not know `outline`. Each of its 15 answers named flags that `outline` 0.51.2 does not have, and ast-grep refused each one. With the whole guide the sifu passed 14 of these 15.

So the bout is the 6 katas that are left, `first` T03 and T06 to T10, in rounds `a` to `e`: 30 attempts, not 125. The recall probe still asks whether Haiku 5.5 knows of `outline`.

## Where it is kept

- `runs/ast-grep/USE/2026-12-14-haiku-none`: this note.
- `runs/ast-grep/USE/2026-12-14-haiku-none-first-a` to `…-e`: the rounds on the `first` set.
- `runs/ast-grep/outline/2026-12-14-haiku-none-outline-a` to `…-e`, and `…-haiku-none-pairs-a` to `…-e`: the rounds on the two `outline` sets.
- `runs/ast-grep/USE/2026-12-14-sifu-first`, `runs/ast-grep/outline/2026-12-14-sifu-outline` and `…-sifu-pairs`: the sifu's attempts.
- `runs/ast-grep/USE/2026-12-14-haiku-probe`: the recall probe.

Each attempt keeps what `bench/keep.py` keeps: the request, the answer, the report and the record.

## What each outcome changes

The sifu comes first.

- **The sifu passes a kata with no guide.** The kata goes into the bout.
- **The sifu fails a kata with no guide.** The kata is read first, because the bout's students get no guide.
- **The fault is in the wording or the reference answer.** The kata is mended. Its sifu runs again in a bout of its own, named as the first with `-mended` at the end.
- **The fault is elsewhere.** The kata is set aside, and the reason is written here. Haiku 5.5 runs no attempt at a kata that is set aside.

The sifu's attempts with the whole guide are reported as data. They decide nothing in this bout. #52 uses them, because its stances hand a guide.

Each kata of the bout is then read by itself:

- **4 or 5 of 5 passed:** Haiku 5.5 does this kata with no guide.
- **0, 1 or 2 of 5 passed:** Haiku 5.5 does not do this kata with no guide.
- **3 of 5 passed:** the kata is reported as split, and no attempts are added.

On made-up students, these readings come out as follows. Each row is a true pass rate, and each figure is how often in 100 that reading comes out of 5 attempts.

| True pass rate | does | split | does not |
|---|---|---|---|
| 0.2 | 1 | 5 | 94 |
| 0.4 | 9 | 23 | 68 |
| 0.5 | 19 | 31 | 50 |
| 0.6 | 34 | 35 | 32 |
| 0.8 | 74 | 20 | 6 |
| 0.9 | 92 | 7 | 1 |

So 5 attempts tell a kata that is nearly always passed from one that is nearly never passed. A kata passed about half the time can come out any of the three ways. The maintainer asked for a handful of attempts, to show a direction, and not for more.

These readings feed #52. They name no technique until [#49](https://github.com/ironblock/Kung-Fu/issues/49) has cut the techniques.

From the recall probe:

- **Two or more recall subjects write `outline`, or two or more names subjects say yes to it and say rightly what it does.** Haiku 5.5 knows of `outline`.
- **No recall subject writes it, and at most one names subject says yes and says rightly what it does.** Haiku 5.5 does not know of `outline`, as far as 10 subjects can show.
- **Anything else, such as one recall subject who writes it.** The probe cannot tell, and says so.

From the recall probe, the newest version of ast-grep that each recall subject names is reported, as the subject wrote it.

## What is expected

The following is a guess, written before any attempt. Haiku 5.5 passes most of the four control katas of the `first` set (T07 to T10). Haiku 5.5 fails some of the six katas there that turn on a fact.

Haiku 5.5 does not know of `outline`, and so fails most `outline` and `pairs` katas. The guess rests on the November bouts of another Haiku model, and on `outline` being newer than much of what such models were trained on.

## How failures are sorted

Each failure is sorted as `AGENTS.md` asks: the student's, the test's, or not known. The sorting uses these words:

- **The student's:** the sifu passed the same kata with no guide. And a reader finds nothing that this variant's request needs and the sifu's variant did not.
- **The test's:** the request, the code or the referee made the failure. The answer does what the wording asks, and the referee refuses it.
- **Not known:** neither can be shown.

A reply that its length limit cut off is a failure of its own kind. Such a reply is found by reading each record and each reply that wrote no answer. Its line in `whose.txt` says that it was cut off.

Before the bout, one made-up failure of each kind is sorted by these words, and the result is written below the go.

## What is measured

- The passes for each kata, beside the count of attempts.
- The failures, sorted, beside the passes.
- The output tokens of each attempt, and of the sifu's attempts.
- What each student wrote about how sure it was, beside whether it passed.

Seconds are written down, and they decide nothing. At least 10 replies are read whole before any reason is given for a number.

## Its size, and what it costs

125 attempts of Haiku 5.5, 50 of the sifu, 10 of the recall probe, and 4 checks.

The sifu of the second study wrote between 8,521 and 59,262 output tokens for one command, 736,977 in all for 30 attempts. So the 50 attempts of this sifu may write about 1.2 million output tokens. This guess comes from another model.

For Haiku 5.5 there is no guess yet. The bout sends 5 attempts first, round `a` of the `first` set on T01 to T05, and counts their tokens. The guess for the whole bout is written here before the rest is sent.

*(Added 2026-12-14 by Claude Opus 5.5, after the first 5 attempts and before the rest were sent: the guess of the cost.)* `first` T01, T02, T04 and T05 were set aside, so the first group was round `a` on T03, T06, T07, T08 and T09. The 5 attempts wrote 10,650 output tokens in all: 914, 1,783, 1,886, 2,921 and 3,146. That is 2,130 for each attempt. The bout is 30 attempts, so the guess for the whole bout is about 64,000 output tokens, and between 27,000 and 95,000 if every attempt wrote as little or as much as the least and the most of these 5.

## What it cannot show

- What Haiku 5.5 does with a shell and ast-grep to run. In this bout, the student writes one command and never runs it.
- Anything about another model. [#54](https://github.com/ironblock/Kung-Fu/issues/54) asks the same of Inkling 2 Mini.
- Whether a guide helps. [#52](https://github.com/ironblock/Kung-Fu/issues/52) asks that.
- How the katas map to techniques. [#49](https://github.com/ironblock/Kung-Fu/issues/49) and [#50](https://github.com/ironblock/Kung-Fu/issues/50) settle that.

## The go

The maintainer gave the go on 2026-12-14. Written down by Claude Opus 5.5 on 2026-12-14.

## Made-up failures, sorted before the bout

Written by Claude Opus 5.5 on 2026-12-14, after the go and before any attempt of Haiku 5.5. Each case is made up. Each is sorted by the words under "How failures are sorted".

- **A made-up failure of the student.** On a kata of the `first` set, in variant 2, the student writes `ast-grep run -p 'console.log($A)' src`. The kata asks for every such call, with any number of arguments. ast-grep runs it, and it misses the calls with two arguments. The sifu passed the same kata in variant 1 with no guide. Variant 2 differs from variant 1 only in its names, and the request holds the same words. Sorted: **the student's.**
- **A made-up failure of the test.** On a kata of the `outline` set, the answer lists exactly the items that the wording describes. The referee refuses it, because the reference also marks one item that the wording leaves out. Sorted: **the test's.**
- **A made-up failure that is not known.** The sifu passed a kata with no guide in variant 1. In variant 3 the renamed function shares its name with a method of a built-in object. The student's answer leaves out one expected match in that file. A reader cannot show that the request held all it needed, nor that the request or the referee made the failure. Sorted: **not known.**
- **A made-up reply that was cut off.** The record shows that the reply stopped at its length limit and wrote no `answer.txt`. Its text gives one draft of a rule over and over. Sorted: **cut off, in a loop.** The score counts it as a failure.

Each case got one sort, and the first case shows that the words can say "the student's".

## A bout of the set-aside katas, asked for after the go

*(Added 2026-12-14 by Claude Opus 5.5.)* After the bout, the maintainer asked for one more bout: Haiku 5.5 with no guide on the 19 katas set aside above. It is set up as the bout is, with the same rounds, variants and kind of student: 95 attempts. Its bouts end in `-setaside`.

Its results are data only. Under the rule above, a kata enters the bout only when the sifu passes it with no guide, and these 19 did not. So they are reported apart, and they do not count.

A failure here cannot be sorted as the student's because the sifu passed, since the sifu did not pass. Each is sorted by what its answer and the tool's output show, and the reason is written in its `whose.txt`. Where they do not settle it, the failure is not known.

## Notes after a review

*(Each note below was added 2026-12-14 by Claude Opus 5.5, after an adversarial review of the pull request. Nothing above "The go" was changed for them.)*

- **How the students were launched departs from the plan's tools.** The plan says each student is a `bench-subject-closed` student. The session that ran the study could not launch one, because it had not started in this repository. So each group of students was launched by a headless Claude Code process, on the same machine.
  - The launcher ran in the students' work directory outside the repository, with a byte-for-byte copy of the agent's definition. It could write only under that directory.
  - `bench/README.md` describes a runner that starts at the repository's root, on a machine of its own, and this was not that. `README.md` beside this note gives the command, which students shared a launcher, and what each student was told that the sifu was not.
- **The rule that sorted the set-aside bout was not tried on made-up failures first.** The note above that sets up that bout says a failure is sorted by what its answer and the tool's output show. But `first` T01 and T04 were sorted the student's from something else: Haiku 5.5 passed them in other attempts of the same bout. That reason was chosen after the answers were read.
- **Failures were sorted again after the review.** 90 failures on `outline` and `pairs` had been sorted the test's: the sifu's 15 with no guide, and 75 of the set-aside bout. The section "How failures are sorted" gives the test's only to an answer that does what the wording asks, and none of these does. So all 90 are not known now.
  - The sifu's failures at `first` T02 and T05 with no guide are not known now too, because no student with no guide has passed them. Each `whose.txt` says so, with the date.
- **The set-aside bout had no guess of its cost, and no first group.** All 95 attempts were sent at once, in five launchers. The maintainer was told about 200,000 output tokens before it ran, and it wrote 177,193.
- **Two parts of this plan are out of date, and are left as they were.** "Where it is kept" names rounds of the `outline` and `pairs` sets with no ending. No such rounds exist: the set-aside rounds end in `-setaside`, and the fresh reader is in `runs/ast-grep/USE/2026-12-14-haiku-none-fresh`.
  - "What each outcome changes" says Haiku 5.5 runs no attempt at a kata that is set aside. It did, as data only, when the maintainer asked after the bout.
- **The made-up failures were committed with the sifu's sorts.** They are in the same commit as the sifu's `whose.txt` files. That commit came before any attempt of Haiku 5.5, and after every attempt of the sifu.
- **2026-12-14, after a second review:** the note above says the launcher ran in the students' work directory. That holds for every launcher but the first. The load check's launcher ran at the root of the repository's worktree, as `README.md` beside this note says.
