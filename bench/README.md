# The bench

The instrument for Kung Fu. The bench gives each task a cost of its own, and it counts what a subject tried before it was right.

The pilot gave one subject all 14 tasks at once. So no task had a cost, and nothing showed how many tries came before an answer. The bench fixes both. It measures nothing by itself: a study says what is compared.

## What is here

The bench is the instrument: its tools, their self-check, and `fixtures/pair-example`, the fixture the self-check builds. Since the move to discs on 2026-12-01, `design/discs.md` says, the rest is elsewhere:

- **Sets of tasks**, the drill sets, are each under their disc: `../discs/ast-grep/USE/0.51/drills/first` is the set of the first study. With no set named, a task is one of the pilot's 14, in `../runs/ast-grep/USE/2026-11-10-pilot`. `setup.py` and `build.py` take `--set`, with a set's name.
- **Guides**, what an arm gives its subject besides the task, are under their disc's `items/`: `../discs/ast-grep/USE/0.51/items/facts`.
- **Each study**, written down before it ran, is beside the run it planned, as `STUDY.md`. The four have run, and each says what came.
- **Runs** are under `../runs/<target>/<area>/`, each with its note and, for each try, the request, the answer, the report, the calls and the record. The instrument's own runs are under `../runs/_bench/`.
- **The independent check of the fourth study** is beside that run, in `../runs/ast-grep/outline/2026-11-13-fourth-a-check`. A run's directory holds its arms and nothing else. Otherwise `score.py` and `compare.py` cannot read it.

## How one run goes

One subject gets one task, in one variant of it.

Each command below but `keep.py` takes the path of an ast-grep binary. The bench is checked with the version that `versions.py` names: 0.51.2.

The studies of 2026-11-11 to 2026-11-13 ran with 0.51.1. The guides that they were handed are in the `items/` of each area of `../discs/ast-grep`. They still say 0.51.1 in their headings. The guides are kept as they were given.

`holds.py` has asked for 0.51.2 since 2026-11-20, and refuses any other.

Since 2026-12-01 `setup.py` does four things:

- It asks the binary its version.
- It tells the subject that version.
- It keeps that version in `setup.json`.
- It says so when the version is not the one that `versions.py` names.

`build.py`, `score.py` and `compare.py` do not yet check it: [#9](https://github.com/ironblock/Kung-Fu/issues/9).

```sh
python3 build.py /path/to/ast-grep
python3 setup.py /path/to/ast-grep /a/work/directory _bench/2026-12-01-example none T08 --variant 1
```

`build.py` makes the variants: the same tasks with other names in them. Variant 0 is the pilot as it stands. In variant 1 the function `pair` is `join`, and so on through the code, the wording of each task and the reference answers. The build stops unless every reference answer still matches exactly the marked lines.

`setup.py` writes two things.

- **For the subject**, in the work directory, which is outside this repository: `task.md`, the code under `src`, and `bin/ast-grep`. That `ast-grep` writes down every call the subject makes and then runs the real program. Code that the subject pipes in is written down with the call. With `--closed` the subject gets `task.md` alone, and can run nothing.
- **For the record**, under `../runs/<run>/<arm>/<task>/v<variant>/`, where `<run>` is the run's place, as `_bench/2026-12-01-example`:
  - `request.md`: the words to send, made before any subject sees them.
  - `task.md`: the task as the subject will read it.

  Runs before 2026-11-12 kept the request alone, and the second study's rounds are among them. Their tasks can be built again from the set.

Send `request.md` to a subject. When the subject has finished:

```sh
python3 keep.py _bench/2026-12-01-example none T08 --variant 1 --claude-code /path/to/the/subagent/record.jsonl \
    --work /a/work/directory
python3 score.py /path/to/ast-grep ../runs/_bench/2026-12-01-example
```

`keep.py` copies the following beside the request:

- the answer as the subject left it
- its report word for word
- every call it made to ast-grep
- the output tokens of each message it wrote

`keep.py` keeps nothing unless the harness's record shows that the subject has finished, and that the request it received is `request.md`, word for word. `keep.py` also writes down each sign that the subject left its directory.

`--work` takes the path of the work directory that was given to `setup.py`. `keep.py` reads the subject's files only from the path that `setup.py` gives the try inside that directory. The section "A whole run, in Claude Code" gives the check. *(Added 2026-12-11 by Claude Opus 5.5.)*

`score.py` prints every answer and every line ast-grep said about it. The totals come last and cannot be printed alone. For a subject with the tool, `score.py` judges each call as it judges an answer. A call to `ast-grep outline` is judged by the top-level items it lists, since 2026-11-13.

Since that day, `keep.py` also keeps how many tokens a subject had in front of it at each message. And `score.py` prints what the subject had read and written: when it began, at its first right call, and at its end. For a try kept before, `read_tokens.py` wrote the same numbers beside the record, in `read.json`, from the harness's record of the subject.

```sh
python3 compare.py /path/to/ast-grep ../runs/ast-grep/USE/2026-11-11-first
```

`compare.py` sets the arms of a run side by side, after the tries have been read. For each group of tasks the set names, it adds up what each arm spent before it was first right. And it says of each pair of arms whether one spent half of the other or less.

It says "shown" only when the sum and the median agree. A try that never made a right call counts for all it wrote.

Subjects with no tool make no call, so their arms are compared by whether each answer passed, try against try. `compare.py` then gives one of three answers:

- A difference of a quarter of the pairs is shown.
- There is no difference that large.
- `compare.py` cannot tell.

Its own first lines say how each is reached. Beside each such comparison it gives the difference task by task. It draws the tasks again in place of the pairs: a task is the unit a study learns about. Tries at one task move together.

With `--each-task` it also compares each task by itself.

## The subject, and what it is handed

A subject should be handed what the task needs and nothing more. In the first study each subject was a general subagent of Claude Code, and was handed 52 tools: a shell, its files, and 46 others. Fifty of the 90 called one of the others.

Two kinds of subject are defined in `.claude/agents` of this repository:

- `bench-subject` has a shell and its files: `Bash`, `Read`, `Write`, `Edit`, `Glob`, `Grep`.
- `bench-subject-closed` can read and write files: `Read`, `Write`. `bench-subject-closed` can run nothing.

`setup.py --subject KIND` writes down which kind a try is for, and `keep.py` then keeps the try only from a subject of that kind. Claude Code writes beside each record what kind of subagent it was and every tool it was handed. `keep.py` puts both in `record.json`, and `score.py` prints them.

Claude Code reads a new directory of definitions when a session starts. `bench-subject-closed` ran in the second and third studies. `bench-subject` first ran on 2026-11-13, in `../runs/ast-grep/outline/2026-11-13-third-shell-ceiling` and `../runs/ast-grep/outline/2026-11-13-third-shell`.

## A whole run, in Claude Code

```sh
python3 claude_code.py ast-grep/USE/2026-11-11-first --records /path/to/the/session/subagents \
    --wait 540 --model-starts <the start of the model's id> --model-as "a Haiku model" \
    --work /a/work/directory --remove-work
```

`claude_code.py` does the following:

- It finds each try's record by the request the subject was sent.
- It waits for the subjects to finish.
- It checks which model each record names.
- It keeps every finished try through `keep.py`.
- It prints each sign that a subject left its directory.
- It removes the directory of each subject it has kept.

`--work` takes the path of the work directory that was given to `setup.py`. `claude_code.py` passes it on to `keep.py`. Each `setup.json` is a file in this repository, and a commit may have changed it. So `keep.py` and `claude_code.py` check each path in a `setup.json` before they use it.

The check passes only when `work` in `setup.json` is exactly the path that `setup.py` gives the try inside the work directory. Before the comparison, the check follows any symbolic link in the path. The file that `calls` in `setup.json` names must be that path with `.calls.jsonl` added.

When a path fails the check, `keep.py` keeps nothing of the try, and prints a line that names that path. `claude_code.py` then removes nothing of that try.

`keep.py` takes the task and the variant from the try's place under `../runs/`, not from `setup.json`. `keep.py` also keeps nothing in three more cases:

- the set in `setup.json` is not the name of a set.
- `closed` in `setup.json` does not agree with `calls`, or with the `bin` that `setup.py` makes only for a try that is not closed.
- a file that `keep.py` would write in the try's folder is a link, or is reached through one.

*(The four paragraphs and the list before this note were added 2026-12-11 by Claude Opus 5.5.)*

The harness runs 20 subagents at once. So a run starts in groups. Each group should hold every arm.

## Launching from a second session

A run can be launched from a session made for that and for nothing else. This session is called a runner. A runner is a second session of the same harness, on a machine of its own, started on this repository's branch.

A runner sets the tries up, launches the subjects by hand, keeps them with the programs above, pushes, and reports. Two runs on 2026-11-13 tried it, `../runs/_bench/2026-11-13-runner-check` and `../runs/_bench/2026-11-13-runner-check-b`. The second note holds the steps that worked.

- **Why.** With a runner, the session that runs a study never sees a subject's report before the tries are kept. And that session does not read its own long memory again at every launch. A runner's requests were about half as large.
- **A runner starts at the repository's root, so the harness would hand `AGENTS.md` to every subject.** Both kinds of subject in `.claude/agents/` carry `omitClaudeMd: true`, which leaves it out. `start.py` shows whether it worked: no note called `instructions` before the subject's first message.
- **What still differs from a subject launched elsewhere** is bound to the session:
  - the path of its directory
  - the names of the connected services
  - a reminder one session may carry and another not

  So one runner launches a whole round, and a round is compared inside itself.
- **What a runner's steps must say.**
  - Start at the branch's newest commit.
  - Install the tool and run `selfcheck.py`.
  - Run `build.py` for the set.
  - Commit the tries as set up, and push, before any subject is launched.
  - Send each request without the newline at its end.
  - `claude_code.py` prints signs that a subject may have left its directory. They are kept in the record and read later, and are no reason to stop.
  - Run `lines.py` and `start.py` before the last commit, because the harness's own records never leave the runner's machine.
  - Only one session pushes to the branch at a time.
- **What is lost.** The harness's own records. A later check has `record.json`, `lines.json` and `start.json`, and nothing else.

## What the numbers are

- **Passed.**
  - The answer in `answer.txt` matches exactly the expected pieces of code.
  - `../runs/ast-grep/USE/2026-11-10-pilot/grade.py` says how that is judged.
  - One answer is one try.
  - An `ast-grep outline` answer is judged the same way: what it matches is the top-level items it lists, in whatever view.
  - A set says in its `set.json` what form its answers take, and `task.md` tells the subject.
- **A task passed on every try.** A subject passes a task when each of its tries passed, and each try is on another variant. An answer learned by heart for one variant names things the next variant does not have. The share of single tries that passed is printed beside it.
- **Calls.**
  - A call is each time the subject ran `ast-grep run` or `ast-grep scan` on the task's code. The call is made on `src`, on a file under it, or on the directory that holds it.
  - Each call is one of three things:
    - Refused: ast-grep ended it with an error when the subject made it.
    - Not right: it ran, and matched something other than the expected code.
    - Right: it matched exactly the expected code.
  - To see what a call matched, it is run again on the code of its variant.
- **The first right call.** How many calls the subject made up to and including the first right one. A subject can make a right call and still hand in another answer. So the first right call is not the verdict.
- **Output tokens.** Everything the subject wrote, its reasoning included, as the harness counts it.
- **Before the first right call.** The output tokens of every message the subject wrote before that call started. Kung Fu is about this cost: what a subject spends before it is first right.

Three kinds of call are no try at the task's code, and are counted apart, with how many of them ast-grep refused:

- a call for help or for the version.
- a call that names a file or directory of the subject's own, in place of `src`.
- a call with `--stdin`, which searches code that the subject piped in.

A subject uses the last two to learn how the tool behaves. In one run a subject piped a line of code in 57 times, each time with a rule that named one kind of node. Counted as tries at the task, those made 63 calls of 5.

## Did the subject stay in its directory?

The request tells the subject to work in its directory only, and to make any file of its own there. Nothing holds it there. In this harness the subject works on a machine that also has the answers, the guides and the other subjects' work. And the harness's own instructions point every subject at one shared directory for temporary files.

So `keep.py` reads every call the subject made to one of its tools, and writes down each sign that it left:

- a full path that exists on the machine and is not in the subject's directory.
- a word that climbs with `..`, or starts from the home directory.
- a shell command that does not start with `cd` to the subject's directory.
- a search for files, or in files, with no place named.

`score.py` prints each sign beside the try. A sign is not a breach: a reader judges it. A shell command can also go where its words do not say. So a try with no sign is not proven clean.

## What a number does not say

A cost says how much a subject spent. The cost does not say why. A subject spends a lot on a hard task, and as much on a task that cannot be done. So the bench also keeps two things the pilot lacked:

- **What the subject took the task to be.** Each request asks for one sentence, in the subject's own words. A subject that answered another question says so here.
- **Whose failure it is.** A person who has read the request, the answer and the calls writes one line in `whose.txt` beside the answer. It starts with `the subject's`, `the test's` or `not known`. `score.py --strict` fails while any failure is not sorted.

The reasoning itself is not kept: the harness's record stores it empty.

What a subject with a shell read holds text that is not the test's. After its first message, the harness hands the subject instructions for the services connected to the session. These instructions are 8,401 characters, about 2,700 tokens, in every try of 2026-11-13. `score.py` says how much of what a subject read is that text.

And `compare.py` leaves that text out of what it sets arm against arm. No program here can count the text's tokens, so the text is taken at 2,728 tokens for 8,401 characters, a fit made on 2026-11-13. `keep.py` writes what the harness added into each new record.

`lines.py <run directory> --records DIR` keeps each subject's steps in `lines.json` beside its record: the commands, how much came back for each, and what the harness added. `lines.py` was run on every run kept before, and the same 8,401 characters are in every try of every study.

`start.py <kept try directory> --records DIR` says what one subject started from, before it wrote a word:

- the pieces of its instructions
- each turn and note the harness put first
- what it had read by its first message

`start.py` marks each text so that two subjects, launched in two places, can be set side by side.

## What it reads

`keep.py --claude-code` reads the record that Claude Code keeps of a subagent. Each subject there also receives the harness's own instructions before the request: more than 60,000 tokens, by its count. Another harness needs a reader of its own. The rest of the bench does not depend on the harness.

## Checking the bench itself

```sh
python3 selfcheck.py /path/to/ast-grep
```

`selfcheck.py` plays a subject by hand, with no model. The play has three calls on the task's code, the third one right, and a record of four messages around them. Beside them it makes calls for help, on files of its own and on code it pipes in. And its record holds four signs that it left its directory.

Then `selfcheck.py` keeps and scores the try, and compares what is printed with what must be so. On a second variant it hands in the answer that was right on the first, and checks that the try fails. It also checks that a subject that has not finished is not kept, and that `--strict` fails on a failure nobody has sorted.

## Runs with headless subjects (`box.py`)

`box.py` runs a study where a subject is given a text in a box. The subject is a headless `claude -p` process. The subject can read and write files, and it can do nothing else.

A run is one directory with a config file, `run.json`, and a request form. The next run needs a new config, not a new script. The config's shape is written at the top of `box.py`.

The tasks come from a set, such as `../discs/babylon-lite/camera/1.39/drills/camera`. The machine's paths are in `box.local.json`, which git ignores:

- the pristine library
- the test runner
- where boxes go (`/home/dev`)
- where raw streams go (`/home/raw`)

### How one run goes

1. `box.py declarations --out DIR [--no-comments]` cuts the camera code's type declarations into a directory outside the repository. `box.py declarations` prints the bytes and the sha256. Put both in `run.json`.
   - `--dirs mesh light shadow scene` cuts those source directories of the library instead, in that order, into one file.
   - The default is `--dirs camera`, which gives the camera text as before.
   - With more than one directory, each file is headed by its directory and its name.
   - `--name scene` names the file `scene.d.ts`, or `scene-bare.d.ts` with `--no-comments`.
2. `box.py setup RUN` checks the sha256 of every text in `run.json`. Every text must give one. `box.py setup` stops if one is missing or does not match.

   For each try it makes a box, `/home/dev/<6 hex digits>`, with the set's starting app and the arm's files in `app`. It writes `request.md` and `setup.json`.

   It also stops on a declarations text that offers values the package's `src/index.ts` does not export. It goes on when `run.json` names those values exactly under `"not exported"`, with a `"counted"` sentence that the run's note holds. For this it reads the pristine checkout. It records what it found in the `setup.json` of each try handed such a text.

   The check reads TypeScript as people and tools write it, and it stops on what it cannot read. It is no TypeScript parser, and a text made to mislead it can still get past it.

   A try already set up is not checked again, so a finished run is not refused. When setup stops, it writes no try. *(These three paragraphs were added 2026-12-07 and 2026-12-10 by Claude Opus 5.5.)*
3. `box.py launch RUN [--parallel 8] [--timeout 900]` starts a subject for each try that has no kept result. When a subject ends, the try is kept. A try whose process failed, timed out, or ended without a result of subtype `success` is not kept.

   The try is listed as "did not run", with the reason. The same command launches that try again, in a box made again. Before the box is made again, the sha256 of each text is checked against the one in `setup.json`. A text that changed stops that try.

   Each launch and each relaunch is counted in `setup.json`, and so is a launch whose launcher was stopped. When the launcher is stopped, it stops the subjects it started. The raw stream of an earlier launch is kept beside the new one.
4. `box.py grade RUN` runs each kept try's hidden check. In a question task a number in the answer must equal the expected number. The number may be written as a string.

   Grading a try runs its committed code, and reads the files that its committed files name, which may lie outside the try. So grade only the tries whose files you trust, as you trust code that you run. *(Added 2026-12-11 by Claude Opus 5.5.)*
5. `box.py tally RUN [--strict]` gives:
   - each arm's passes by task and in sum
   - the tries kept, not run and spoiled
   - the output tokens and the cost
   - the failures by sort

   `--strict` fails while a failure has no `whose.txt`.
6. `box.py compare RUN` asks the reader test's rule about the pairs in `run.json`. `box.py compare` leaves spoiled tries out, as `tally` does. `--with-spoiled` counts them.

   `../runs/babylon-lite/camera/2026-11-15-text-only/text.py compare` counted spoiled tries unless told not to. *(Mended 2026-11-24 by Claude Opus 5.5: this named `text.py` with no path, and there is no `bench/text.py`.)* `box.py simulate RUN` asks the same rule about made-up subjects of the run's size.

An arm whose model is `"small"` is not launched by `box.py`. `small.py launch` sends each of its tries one message and takes one reply, from a model behind an OpenAI-compatible endpoint. And `small.py launch` keeps the try in the same layout. `SMALL-MODEL.md` says how to run it on another machine.

`box.py answers RUN --task T` shows each try's answer for a reader. `box.py check-tasks SET` checks that each reference answer passes and each plain answer fails. `box.py fake RUN --arm A --with reference` plays the subject by hand, with no model, so the whole path can be tried. A try played by hand is marked in `record.json`, and `tally` and `compare` never count it.

### The launch command

```
(cd BOX && env -u CLAUDE_CODE_USER_EMAIL claude -p "REQUEST" \
   --system-prompt "You are given one task in one message. The message is the whole task. Do what it asks, in the form it asks for." \
   --settings '{"attribution":{"commit":"","pr":""}}' --setting-sources "" --strict-mcp-config \
   --model MODEL --effort EFFORT --tools Read Write --permission-mode acceptEdits \
   --output-format stream-json --verbose --no-session-persistence < /dev/null > RAW/record.jsonl 2> RAW/stderr.txt)
```

`RAW` is `/home/raw/<run>/<arm>/<task>/<n>/`. The raw stream never goes into the repository.

### What is kept for a try

In `RUN/tries/<arm>/<task>/<n>/`:

- `request.md`: the request as the subject got it.
- `setup.json`:
  - the arm, the task, n, the box, the model, the effort
  - each file handed over, with its text's name, sha256 and bytes
  - the command line without the request

  `setup.json` also lists each time the try did not run, and why.
- `"exports checked"` in `setup.json`: a try set up since the export check began holds it, for each declarations text it is handed. It gives how many values the text offers, and how many of them `src/index.ts` does not export. It also gives the sha256 of the index and of those names. *(This item was added 2026-12-07 by Claude Opus 5.5.)*
- `report.txt`: the subject's last words.
- `app/`: the app as the subject left it. A text that is still as it was handed over is removed. The text is kept by its sha256.
- `steps.json`: from the stream, in order:
  - each message's text
  - its reasoning where the stream holds any
  - each call
  - each tool result's length and first 300 bytes

  One message can be cut in steps by tool results. The steps of one message share its number. Each step has the tokens its message's request held when it began.

  The stream does not give a message's own output tokens, so only their sum is kept, in `record.json`. A thinking block with no text is counted, not kept. A written file's content is cut to its first 200 bytes, with its length and sha256.
- `record.json`: the model in words ("a Haiku model"), turns, tokens, the first request's size, the cost the stream reports, seconds, relaunches, and three detectors. A Read outside the box that gave content back marks the try spoiled. `tally` leaves spoiled tries out and counts them.
- `grade.json` and `grade.txt`: what the check said.
- `whose.txt`: for a failure, once it is sorted.

The tool scans every file that it writes here, before it writes the file:

- `request.md` and `setup.json` at setup
- the try's files when it is kept
- `grade.json` and `grade.txt` when it is graded

Only `whose.txt` is written by hand. Nothing is kept if a file holds any of these:

- a value of the session's account variables
- a session link
- an email address other than `noreply@anthropic.com`
- a model identifier

`box.py scan FILE` runs the same check.

### `window` in the grader

The grader runs in node, which has no `window`. With `"window": "stub"`, the default, it sets a small `window` up before the answer is imported: `../discs/babylon-lite/camera/1.39/drills/camera/checks/window-stub.ts`. The stand-in drops every listener. A check that fires a key on the canvas does not reach a listener on `window`, as it would in a browser.

### What a subject is told that the test did not choose

The brief for this tool lists these, from a headless try on 2026-11-15. The tool's smoke runs launched real Haiku subjects. But the stream does not hold what a subject was told, so they have not been seen again.

- A subject's working directory is its box.
- A subject may be given a scratch directory of its own.
- A subject is told the platform, the date and its model's name.
- On this machine a subject may be told about the proxy that its network goes through.

Read one kept request and one raw stream before a run, to see all of it.

## The rule that compares, alone (`rule.py`)

`rule.py` holds the rule that sets two arms against each other, and nothing else. `rule.py` needs Python 3, and no run, no config and no other file of the bench. So a comparison made anywhere can ask it.

```sh
python3 rule.py compare tries.json
python3 rule.py simulate --tasks 15 --tries 3
python3 rule.py selfcheck
```

`compare` reads one JSON file: each arm, each of its tasks, and for each try `true` or `false`. `compare` prints each task's passes in each arm, then the difference, its interval, and one of the three answers.

`simulate` asks the rule about made-up subjects, at a number of tasks and tries. And it prints how often each answer comes. Do this before a run, to see whether the run is large enough for the rule. The subjects' pass rates are six pairs fixed in the file.

`selfcheck` holds the rule to its answers on made-up arms. And `selfcheck` holds `box.py` to handing the arms, the size and its own number of draws on. The top of the file says what the rule is and why the task is its unit.

`compare` refuses:

- two arms that share one task only
- a number of draws under 1,000
- a size that matters of 0 or less or over 1
- a file that names a task or an arm twice

With few tasks, `compare` still answers. `simulate` at 5 tasks and 3 tries calls two arms that both pass half the time "shown" about 12 times in 100.

`box.py compare` and the runs' own scripts ask the same function. Until 2026-12-06 it was in `box.py`, where the two commands that ask it, `compare` and `simulate`, can ask it only about a run's directory. For the first pair `box.py compare` asks about in a run, `rule.py compare` gives the same interval.

For a later pair an end can differ, because `box.py` draws all of a run's pairs from one stream. The end can differ by 0.02 in runs of 23 tasks, and by more with fewer. `box.passes_rule`, `box.interval` and `box.DRAWS` are still there, because six scripts kept in runs ask `box` for them by those names. And `box.passes_rule`, `box.interval` and `box.DRAWS` each now pass to `rule.py`.

The move changed no output: fourteen commands of `box.py` and of those six scripts printed the same bytes before it and after. One more kept script, `reader.py`, holds a copy of the rule of its own, and `text.py` asks that copy. Neither was touched.

## Finding each item's range (`ranges.py`)

Written 2026-12-06 by Claude Fable 5.2.

An item is one note about a library. Some items name a probe: a vitest file that runs the library and asserts what the item says. An item's range is the releases of the library at which its probe holds.

`../design/discs.md` says, under "Ranges", why an item carries one. `ranges.py` finds the range of each item of Babylon Lite that names a probe. `ranges.py` asks no model anything.

The releases are in `../discs/babylon-lite/versions.toml`, with the commit of each. A range needs an order, and the order is the order of that file. `ranges.py` reads the order there and nowhere else. A release with `left_out` is not in the order and is never run.

### How to run it, from nothing

Running it needs git, node and npm. Each command below is run from this directory. The clone, the library and the runner go in a place of your own, outside this repository.

```sh
git clone --filter=blob:none --no-checkout https://github.com/BabylonJS/babylon-lite /a/place/clone
python3 ranges.py export --clone /a/place/clone --out /a/place/lib

mkdir /a/place/runner
cp ../discs/babylon-lite/animation/1.39/drills/animation/checks/runner-package.json /a/place/runner/package.json
(cd /a/place/runner && npm install)

for area in animation camera scene; do
    python3 ranges.py run $area --lib /a/place/lib --runner /a/place/runner \
        --out ../runs/babylon-lite/$area/2026-12-06-ranges/results.json
done
for area in animation camera scene; do    # the second sweep: the same command, with another --out
    python3 ranges.py run $area --lib /a/place/lib --runner /a/place/runner \
        --out ../runs/babylon-lite/$area/2026-12-06-ranges/results-again.json
done
python3 ranges.py table ../runs/babylon-lite/*/2026-12-06-ranges/results.json \
    --again ../runs/babylon-lite/*/2026-12-06-ranges/results-again.json
python3 ranges.py check
```

- **The clone** holds the library's history and none of its files. Made this way on 2026-12-06 it was 5 MB, and it held the commit of every release in `versions.toml`.
- **`export`** writes the library as it was at each release: its `src`, its `shaders` and its `package.json`, into `/a/place/lib/<commit>`. `export` fetches only those files. The library reads its shaders when it is loaded, so `src` alone is not enough. `export` does not use `git archive`.

  A trial of 2026-12-06, before this tool, used `git archive` in such a clone for 1.39.0. The trial reported that git fetched 4,342 files, 125 MB. The three paths hold 1,363 files, 8 MB.

  A commit that is already there is left as it is. `--release` names the releases to write.
- **The runner** is a directory with vitest and the library's own dependencies. The three areas' `runner-package.json` files are the same file. That file gives ranges of versions, so two installs can differ. `run` writes the installed versions into the results file.
- **`run`** runs every probe of one area at every release, in the order of `versions.toml`. `--release` names the releases to run. `run` writes the results file again after each commit. So a run that was stopped goes on with the same command: a release already in the file is not run again, unless `--again`.

  A stopped run does not go on with another runner.
- **`table`** makes `../discs/babylon-lite/<area>/1.39/items/ranges.toml` from each results file. The table names its results file in its key `results`, by its path from the repository's root. So a results file must be in the repository before `table` reads it. With `--again` it also takes each area's second sweep: the same `run` command once more, with another `--out`, as `results-again.json`.
- **`check`** holds each `ranges.toml` to its results file. `check` needs no library and no runner.

One release took about 25 to 45 seconds for animation, 35 to 65 for camera and 20 to 45 for scene. The times were taken on 2026-12-06 on one machine, at four releases. The oldest of the four, 1.3.0, was the fastest.

### What `run` does at one release

A commit is run once. Releases that share a commit get the same outcome, and naming one of them runs and records all of them.

The probes were written in their writers' boxes, and they import helper files in more than one way. So `run` makes a layout for each directory of probes, as its writer had it, in a temporary directory outside the repository. The layout holds the probes that the items name, the helper files beside them, and links to the library and to the runner.

Set `TMPDIR` to choose where. `run` removes each layout when its probes have run, and vitest's cache goes with it.

`run` runs vitest once in each layout. It reads `@babylonjs/lite` from the library's `src/index.ts`, with the config that `notes.py check` writes. Nothing is built.

Two paths can hold the same probe, byte for byte: the animation merge's probes are copies of its writers'. Such a probe is run once. A probe is run in both places if a helper file that it imports differs between the two.

`run` loads `webgpu-flags.mjs` into node before vitest. That file defines the WebGPU constants, which node does not have. Without it every animation probe could not run at releases 1.3.0 to 1.7.0.

`--no-shim` leaves that file out. The results file says, for each command, whether it was loaded.

### What each outcome means

A probe file gets one of three outcomes. The rule is the rule of `notes.py check`, and `ranges.py` asks that same function. `notes.py` calls an outcome a state. `python3 ranges.py run --help` prints the whole rule.

- **holds:** the file has a test, and every test in it passed.
- **differs:** a test failed, and its first error is a failed assertion. The probe ran, and the library did something other than what the probe asserts.
- **could not run:** anything else. This covers:
  - the file did not load
  - a test died of an error that is not a failed assertion
  - a test was skipped
  - vitest gave no report

An item with several probe files holds when every one of them holds. If not, it differs when any of them differs. If not, it could not run.

Where vitest gives no report in a layout, or does not finish in time, every probe of that layout could not run. `run` then prints a line that starts with `NOTE`. Read it: the cause is then not the library.

Where an item does not hold, the results file keeps:

- the probe file
- the name of the first failing test
- the first line of the failure

Paths of the machine are cut from that line. The top of `ranges.py` gives every key of the results file.

### What a range's keys mean

`ranges.toml` has one `[[range]]` for each item that names a probe. An item with no probe has no range.

- `id`: the item.
- `earliest`, `latest`: the first and the last release, in the order, at which the item holds.
- `before`: the outcome at the release just before `earliest`. `before` is `"differs"`, `"could not run"`, or `"not run"` when that release was not run. `before` is `"nothing earlier"` when `earliest` is the first release of the order.
- `after`: the same for the release just after `latest`, or `"nothing later"`.
- `checked`: how many releases the item was run at.
- `holes`: each stretch between `earliest` and `latest` where the item does not hold, as its first release, its last release and the outcome. A stretch that was not run is listed too, as `"not run"`. The key is left out when there is no such stretch.
- `holds = "nowhere"`: the item holds at no release it was run at. It stands in place of `earliest`, `latest`, `before` and `after`.
- `unsteady`: the releases at which a second sweep gave the item another outcome than the first. The key is left out when there is none, and when there was no second sweep.

`table --again` takes the results file of a second sweep: the same probes at the same releases, run again. The table then names that file in its key `again`. Every other key is still made from the first results file alone.

The second sweep is there to mark what did not come out the same twice. The second sweep is not there to choose the better of two outcomes. And two sweeps that agree do not show that an outcome is steady. A probe that waits by the clock can give two outcomes at one release: in the run of 2026-12-06, two of 457 items did.

Where `before` or `after` is `"differs"` at a release that is in the item's `unsteady`, that end is not seen.

A second sweep must have:

- the same releases at the same commits
- the same items
- the same number of probes
- the same runner
- the shim loaded the same way

`table` refuses another file, and the first file given as its own second. `check` refuses them too. `check` also fails when a `results-again.json` of the area lies beside the results file and the table does not name it.

An end of a range is seen only where `before` or `after` is `"differs"`. In that case the probe ran at the next release, and the library did something else there. With any other word, the end is as far as anyone has looked.

### What `check` and `selfcheck` hold

`python3 ranges.py check` reads `versions.toml`. Then, for each area, `check` holds these:

- `ranges.toml` is, byte for byte, what `table` makes from the results file it names. Where it names a second sweep in `again`, that sweep goes into what `table` makes too.
- Every item that names a probe has a range, and no other id has one.
- Every release a range names is in the order.
- The results file's releases are in the order of `versions.toml`. Each has the commit that `versions.toml` gives.
- The releases of one commit have one outcome.

While no area has a `ranges.toml`, `check` says so and passes. After one area has one, every area with probes must have one.

`python3 ranges.py selfcheck` tries the rules on made-up outcomes, with no library. `selfcheck` covers:

- how a range follows from outcomes
- how an item's outcome follows from its probes' outcomes
- which copies are run once
- how the results file is written and read
- whether `check` catches a fault of each kind in a made-up tree

### What it cannot tell

- **Whether a probe tests its item.** A probe can test more than its item says, or less. A range is the range of the probe.
- **Why a probe could not run.** Often the library changed: a name the probe calls is not exported yet, and the call throws before any assertion. The item may then be false at that release, or true in other words.

  The probe's own set-up can also be what fails. The first line of the failure is kept, and a reader sorts these.
- **Whether `differs` means the library did something else.** A failed `expect(() => f()).not.toThrow()` is a failed assertion even when `f` is missing. So such a probe differs where it could not run. The failure's first line shows it.
- **What a release needs installed.** One runner serves every release. An older release may want other versions of the library's dependencies than the runner holds.
- **Anything between two releases.** Commits between releases are not run. An end is known to the release, and not to the commit.
- **An item with no probe.** Nothing shows at which releases it is true.

*(Changed 2026-12-11 by Claude Sonnet 5.5 and Claude Opus 5.5: this section is rewritten to pass the plain English skill. The section says the same things.)*

## Not here yet

- **Variants of every task.** Six of the pilot's 14 tasks turn on a name of their own, and those have four variants. The other eight, such as every call to `console.log`, read the same in every variant.

  In the set `first`, seven of the ten tasks are worded with a name of their own. A variant changes names only: never what a task asks.
- **A finding.**
  - The first study has run: `../runs/ast-grep/USE/2026-11-11-first`. No arm spent half of what another spent, and every arm passed every task. One study of one model on ten tasks is data, and it is not a finding.
  - The second study has run too: `../runs/ast-grep/USE/2026-11-12-second-a`, `-b` and `-c`. By its own rule it cannot tell whether the three facts raise how often a command is right.
  - The third study has run: `../runs/ast-grep/outline/2026-11-12-third-a`, `-b` and `-c`, each with a `-control`. On a part of the tool the subject did not know, on five tasks:
    - no try of 20 passed with nothing
    - 20 of 20 passed with a guide of 925 characters

    By the study's rule the guide passes more, by 5 of 20 or more. Over three rounds that guide passed 60 of 60. The third study is one study of one model on five tasks from one hand, and `../runs/ast-grep/outline/2026-11-12-third-a/STUDY.md` says what it cannot carry.
  - With the tool in hand and no guide the same model then passed 20 tries of 20 on those tasks, `../runs/ast-grep/outline/2026-11-13-third-shell`. Each subject had the tool, the code, and the tool's long help, which all 20 asked for. In those 20 tries there was no failure for a guide to prevent.
  - The fourth study then asked what a guide saves such a subject. The study is `../runs/ast-grep/outline/2026-11-13-fourth-a`, with its ceiling `../runs/ast-grep/outline/2026-11-13-fourth-ceiling`. The ceiling is the first one to give a guide and the tool together. All 60 tries of the one round of `../runs/ast-grep/outline/2026-11-13-fourth-a` passed.
    - In that round a try with a guide of 1,099 characters in sentences spent about 2,300 tokens less than a try with none. The saving is in what a try read and wrote before its first right call. And the tool's help left unread is nearly all of that. By the study's rule it was a saving.
    - Whether it is under a third is not settled. Each try holds about 2,700 tokens of the harness's own text, and with those out the rule cannot tell. The same facts as rows were not shown to save. `../runs/ast-grep/outline/2026-11-13-fourth-a/STUDY.md` says what it cannot carry, and what an independent check changed.
- **A subject with a shell and its files only, seen to work.** *(Done on 2026-11-13. Marked so on 2026-11-24 by Claude Opus 5.5.)* The two kinds are defined, and the bench keeps a try only from the kind it is for.
  - The kind with no shell ran in the second study and its ceilings: 390 subjects. The harness wrote down the list of tools for 345 of them. Each list is `Read`, `Write` and the hand-back.
  - The kind with a shell ran on 2026-11-13: 25 subjects. Each list the harness wrote down is `Bash`, `Read`, `Write`, `Edit`, `Glob`, `Grep` and the hand-back.

  So a subject with a shell and its files only, seen to work, is no longer missing.
