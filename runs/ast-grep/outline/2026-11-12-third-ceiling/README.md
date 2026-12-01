# 2026-11-12-third-ceiling: can each `outline` task be done from its wording and a guide?

The first part was written before the run. The study is `../2026-11-12-third-a/STUDY.md`.

- **What.** The stronger model, as a subject of the kind `bench-subject-closed`, on each of the six tasks of the set `outline`, in variant 1, once in each of four arms: 24 tries. A subject gets `task.md` and the files of its arm. It gets no code and can run nothing.
- **The arms, and what each is given.**

| arm | the file | characters | its SHA-256 sum begins |
|---|---|---|---|
| none | nothing | 0 | |
| outline-skill | `SKILL.md`, from `ast-grep/skills/outline` in <https://github.com/ast-grep/agent-skill> at commit `0613dc7` | 3,436 | `ebd4c3a7` |
| help | `help.txt`, what `ast-grep outline --help` prints in 0.51.1 | 7,939 | `488433c9` |
| facts | `facts.md`, from `../../../../discs/ast-grep/outline/0.51/items/outline` | 925 | `460bb561` |

- **Why.** A task goes into the study when a stronger subject can do it with exactly what an arm's subject is given. The stronger model did not know `outline` either, so its try with nothing is expected to fail, and says that the task cannot be guessed.
- **What each outcome changes.** A task the ceiling passes in at least one arm with a guide goes in. A task it fails in all three is read first. If the fault is in its wording or its expected items, it is mended and its ceilings run again. If not, it is taken out before the study runs.
- **What is kept.** For each try: the request, the task as the subject read it, the answer, the report, the output tokens of each message, each sign that the subject left its directory, the kind of subject and the tools it was handed.
- **What it does not show.** How often the stronger model passes, or anything about the Haiku model. There is no ceiling here for the arm "other skill" or for the control tasks: the maintainer agreed to that with the go.

## What the test takes for granted

Each points at words in a kept request or task, at the kind of subject, or at a check that runs.

1. **The subject cannot run the tool or look anything up.** Its kind is handed `Read` and `Write`, and `keep.py` keeps no try from another kind. The request says: "You cannot run ast-grep."
2. **The subject knows that it will not see the code.** The request says: "You cannot see the code either. The `src` that the task speaks of is not in that directory". This line is new. Both fresh readers said its want could be read as a broken setup.
3. **The subject's directory holds `task.md` and its arm's files, and nothing else.** `setup.py` writes them, and `setup.json` lists them.
4. **The subject knows which subcommand is wanted.** Every task begins "An `ast-grep outline` command that lists", and `task.md` says: "in the form `ast-grep outline ... src`".
5. **The answer is one line, and `src` is the path.** `task.md` says both. The grader reads the first line that is not empty. It takes `src`, `src/` and `./src` alike, and it leaves out an answer's own `--json`: both were refusals until a fresh reader asked what the grader does with them. The self-check covers each.
6. **The grader reads the line as a shell does.** A `|` or a `(` with no quotes is refused, as a shell would not pass it on. A `$` that ends a word stands for itself, with or without quotes: `--match ^name$` was a refusal until today. The self-check covers it. The task does not say how the line is run, and a subject may fear that a quoted `|` breaks "No pipes".
7. **The subject knows what is graded.** `task.md` says: "It is graded on which top-level items it lists. ... How the items are shown does not matter." The grader asks for JSON and takes the top-level items, and the self-check shows that every view gives the same ones.
8. **The wording alone settles what counts.** The tasks' author checked each reference answer and several wrong ones. This ceiling is the other check.
9. **The subject does not know `outline`.** The probe `../../USE/2026-11-12-probe-known` supports it for the Haiku model. This run's arm with none, and the first round of the study's, ask it task by task.
10. **For the control tasks: the subject knows how to write a whole rule on one line.** `task.md` does not say how. In the second study all 87 inline rules of subjects with no guide had their braces, and the nine that failed on form had read a guide that shows rules another way. The guides this study gives beside a control task show no rule at all. So the line is left as it was, and this is the reason.

**Not checked:** what the harness's own instructions say, about 3,700 tokens that each subject reads first. A subject's reasoning is not kept.

## The fresh readers

On 2026-11-12 two fresh readers, the stronger model with no tool, each read one request and its task: T05 of the set `outline`, and T08 of the control tasks. Each said rightly what is asked and in what form, and neither found the two texts at odds.

**Changed for what they found:** the line that says the code is not there, the three ways the grader reads a path, a `--json` and a `$`, all told above.

**Left, and why.**

- "Every file counts" can be read as a hint that some files are hidden, and a subject may add flags for that. The grader runs what is written.
- T05 does not say whether `export default name;` counts. The tasks' author lists it as unsettled: `outline` never lists such a statement, and the code holds none.
- The control task does not say how a rule goes on one line. See 10 above.
- One word must say how sure a subject is of its answer.

**What they answered.** The reader of T05 wrote `ast-grep outline --kind export src` and called it a guess: "I have no reliable memory of an `outline` subcommand or its options." The reader of T08 wrote a rule in braces and called it sure.

## What came

Written after the run, from `score.py` and from all 24 answers, each read with what the tool said.

| arm | tries passed, of 6 | output tokens |
|---|---|---|
| none | 0 | 101,932 |
| outline-skill | 5 | 114,914 |
| help | 5 | 160,084 |
| facts | 5 | 43,748 |

This is one try at each task in each arm. None of what follows is a finding.

- **With nothing, the stronger model could not guess the subcommand.** All six answers were refused: five for a flag `--kind` and one for `--regex`, neither of which `outline` has. Two also wrote `--exported`, and one `--name`. It called all six a guess. So the tasks cannot be done from the wording by a subject that has never seen `outline`, which is what this arm was built to find. The six are sorted as the test's.
- **With any of the three guides it passed T01, T02, T03, T04 and T06.** Those five go into the study.
- **T05 failed in all three arms with a guide, on the same item, and is taken out.** Each answer keeps the items whose first line begins with `export`. `outline` takes the last line of a statement written over several lines as its first: the re-export at `src/index.js:9` is known to it as `} from "./roster.js";`. So each answer missed that one item of nine. The wording is right and the expected items are right. No guide says this of `outline`, and none says that an export list or a re-export is an item of the type `module`, which the reference answer turns on. So nothing given here could have passed it, and by the study's rule it is taken out before the run. The three are sorted as the test's.
- **Most passing answers do not go the reference's way.** Thirteen of the fifteen use `--match`, most of them with a regex on the first line. On T04 no answer names the types `constant` and `variable`, not even with the facts guide, which gives them: all three match on `export const` and `export let`.
- **The wrong line of the facts guide cost nothing here.** With that guide the stronger model passed T04 and T06, the two tasks its third fact bears on.
- **With the facts the stronger model wrote least.** About 7,300 output tokens for a try, against about 19,000 with the skill, 27,000 with the help and 17,000 with nothing. One try at each task is too few to make anything of it.
- **It was sure once.** It called one answer sure, T01 with the facts, and that one passed. It called the other 17 answers with a guide unsure.
- **What it cost.** 420,678 output tokens of the stronger model. The study guessed about 590,000 for these 24 tries.
- **Each subject was what it should be.** Every record names the kind `bench-subject-closed`. For 19 of the 24 the harness also wrote the list of tools, and each list is `Read`, `Write` and the hand-back. No record holds a sign that a subject left its directory. Each read between 3,697 and 3,723 tokens before its request.

## A correction, 2026-11-12

The reason given above for T05 is too narrow. The planning session ran the tool on a file of its own, and the commands are in its note to the maintainer. For an item written over several lines, `--match` reads the line that holds the item's name. That is the last line of a re-export, and it is the second line of a function whose name stands on its second line: `--match '^export function'` then finds nothing. The item's line number is still that of its first line. So "the last line as its first" was true of the one item the answers missed, and not of the tool. The three sorting lines are corrected. T05 stays out: no guide holds this either.

## Two more arms, 2026-11-12

Written before these ten tries. The study added two arms after the planning session read it, and the maintainer said yes to ceilings for them.

- **What.** The stronger model on the five tasks that are in the study, in variant 1, once in each of two arms: ten tries.

| arm | the file | characters | its SHA-256 sum begins |
|---|---|---|---|
| names | `flags.txt`: the lines of `ast-grep outline -h` that name a flag | 337 | `9e9a1e2c` |
| short-help | `short-help.txt`: what `ast-grep outline -h` prints | 2,010 | `dfb78b50` |

- **Why.** These two steps of the ladder are there because they can fail. A failure of the Haiku model with the names alone is read against what the stronger model does with the same text.
- **What each outcome changes.** Nothing about which tasks are in the study: that is settled. A task the stronger model fails here with the names is one where the names are not enough for either model, and the study says so beside the Haiku model's result.
- **What is expected** is in the study, task by task: with the names, T01, T03 and T06 pass only by a guessed value of `--items`.

### What came of the two more arms

Written after the ten tries were kept, from `score.py` and from all ten answers, each read with what the tool said.

| arm | tries passed, of 5 | output tokens |
|---|---|---|
| names | 0 | 82,695 |
| short-help | 4 | 109,681 |

One try at each task in each arm. None of this is a finding.

- **With the names of the flags alone, the stronger model passed nothing.** So the lowest step of the ladder can fail, which is what it was added for.
- **It failed in three ways, and each is a thing the names do not say.** On T01 and T06 it set no `--items`, and a directory lists exported items only. On T02 and T04 it wrote `--items exported`, a value the flag does not take. On T03 it asked for a type `import` that `outline` does not have.
- **The study expected T02 and T04 to be able to pass with the names, since the default lists what they ask for.** They did not: the subject would not leave `--items` out, and guessed at its value. With `--items` taken off, both commands pass. On T04 it guessed the types `variable,constant` rightly.
- **With the short help it passed four of five.** T06 failed: `--items structure --type function` also lists a `const` or a `let` that holds an arrow function and is not exported, where the three longer texts led to a `--match` on the line. The study expected T01 and T06 to turn on whether the subject sets `--items` unprompted. It did so on both.
- **All six failures are sorted as the test's.** In each the arm's text does not hold what the answer needs. On a ladder that is by design: it is where a step fails.
- **What it cost.** 192,376 output tokens of the stronger model, against a guess of 175,000.
- **Each subject was what it should be**: the kind `bench-subject-closed`, and no sign that one left its directory.

*(Paths in this note were rewritten on 2026-12-01 by Claude Opus 5.5, for the move to discs: `design/move.tsv` maps each old path to its new one. At commit db4da51ff they read as first written.)*
