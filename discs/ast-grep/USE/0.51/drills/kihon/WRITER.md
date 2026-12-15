# For the writer of the kihon sets

You are asked to write katas for a bench. A kata is one search task. Read this note to its end before you do anything else. It says what to write, from what, and what you may open.

You write two sets:

- `kihon`, in `discs/ast-grep/USE/0.51/drills/kihon`. Nine katas, in JavaScript.
- `kihon-outline`, in `discs/ast-grep/outline/0.51/drills/kihon-outline`. Four katas, in JavaScript and TypeScript.

This note is kept in `kihon`, and `kihon-outline` points at it.

## What the bench does with a kata

A student, which is a model, is put in a directory. The directory holds `src`, some code, and the tool `ast-grep` 0.51.2. The student is given the wording of one kata, and writes one `ast-grep` command for it. The command is run in the directory, and graded on what it matches.

- For `run` and `scan`, a match is each piece of code that the command prints.
- For `outline`, a match is each top-level item that the command lists.

The command passes when it matches every piece of code that the kata describes, once each, and nothing else. A match must be the right piece of code, not only start on the right line: the name of a function is not the function.

## What you write

Each set is a directory that holds four things.

- **`marked/src/`** holds the code. Write 150 to 400 lines in all, over three to six files, about a small program, such as a shop or a queue of jobs.
  - At the end of each line where an expected match starts, put a marker: `// @T01`, or `// @T01 @T04` when two katas expect a match there.
  - The markers are the truth that the build holds the reference answers to. So place each marker by reading the code, and not by running a command.
- **`tasks.md`** has a title line, then one paragraph for each kata: `T01. Every call to ...`. Each paragraph says what counts, what does not count, and what the match is (the call, the statement, the whole declaration). Name the cases that are not counted, as the code holds them.
- **`reference/answers.txt`** has one line for each kata: `T01: ast-grep ... src`. The command searches `src`, and `src` is its last word. The command must run with no shell. So do not use pipes, and do not put a `$` inside double quotes.
- **`set.json`**, in the form of `discs/ast-grep/USE/0.51/drills/first/set.json`.
  - `code` is one sentence for the student: what is under `src`, and which files count.
  - `names` gives the names that change from variant to variant. Give four variants, and variant 0 is the set as it stands.
  - Rename only the names that a kata turns on, and the decoys built from them, such as `wrapAll` beside `wrap`. A new name must not be a word that the code already holds. `bench/variants.py` says how names change in code, in wordings and in answers.
  - `wrappers` is `{}` unless you need it (see `bench/sets.py`), and `groups` is `{}`.
  - For `kihon-outline` only, add `form` and `graded`, given below.
- **`README.md`** is your record. See the end of this note.

Each kata expects 3 to 12 matches.

## Rules for every wording

- A wording says what to find, in the words of the language: a call, an argument, a statement, an interface. It never names a subcommand of the tool, a flag, a rule key, a kind of node, or how the tool works. A student must choose the command.
- Each wording has one reading. Read it as someone who knows the language and has never seen the tool. If it can be taken two ways, word it again. Another reader will do this after you.
- The code holds the cases that a first guess gets wrong. Among them are names that start the same, method calls beside plain calls, and the word inside a string or a comment. The code also holds each case that the kata's paragraph says is not counted.

## The katas

Each line below says what the kata asks for, and what the reference answer must be built on. The reference answer must use what the line names. The reference may use more only where it cannot pass without more, and the record says why.

If you find another command that passes, write it in the record, with what it uses. Do not change the reference to it.

### `kihon`

Its `code` sentence says that every file under `src` is JavaScript and counts. The set has no `form` and no `graded`, so the bench's own lines are used: an answer is `ast-grep run ...` or `ast-grep scan --inline-rules '...' ...`.

- **T01.** Every call of the plain function `wrap` with exactly one argument, whatever the argument is.
  - The reference is `ast-grep run` with a pattern that holds one metavariable that stands for one node.
  - The code holds `wrap()` and calls with two or more arguments.
  - The code also holds a method `wrap` called on an object, and a function whose name starts with `wrap`.
  - The code also holds the declaration of `wrap`, and the word in a string.
- **T02.** Every call of the plain function `pair` whose two arguments are the same code, such as `pair(total, total)` and `pair(row.id, row.id)`.
  - The reference is `ast-grep run` with a pattern that holds the same metavariable twice.
  - The code holds calls with two different arguments, and calls that differ only a little (`pair(row.id, row.ids)`).
  - The code also holds calls with one or three arguments, and method calls.
- **T03.** Every call of the plain function `emit`, with any arguments or none.
  - The reference is `ast-grep run` with a pattern that holds a metavariable that stands for any number of nodes.
  - A call nested in the arguments of another call of `emit` counts too.
  - The code holds method calls, `emitAll`, and `emit` passed as a value without a call.
- **T04.** Every call of the plain function `emit` whose first argument is the string `"done"`, whether more arguments follow it or not. So `emit("done")` counts.
  - Try the patterns that a first user would write. One such pattern has a comma after the string, and then a metavariable for any number of nodes. Record what each pattern matches.
  - The reference is the simplest single command that passes, and it may need `scan`.
  - Write down why each simpler command fails.
- **T05.** Every call of the plain function `check` with the single argument `ready`, the name on its own, however the call is written.
  - The call may have spaces inside the parentheses, be split over two or more lines, or have a comment inside. A search for the text `check(ready)` misses some of them.
  - The reference is `ast-grep run` with a pattern that holds no metavariable.
  - The code holds `check(ready, 1)`, `check(readyNow)`, `check("ready")`, `checkAll(ready)` and method calls.
- **T06.** Every `var` statement that declares exactly one variable, gives it a value, and ends with a semicolon.
  - The reference is `ast-grep run` with a pattern that ends with a semicolon.
  - The code holds `var` statements with two or more variables, with no value, and with no semicolon. The code also holds `let` and `const` statements of each shape.
  - Record what the same pattern without its semicolon matches.
- **T07.** Every regular expression literal, such as `/ab+c/g`, wherever it stands.
  - The reference is `ast-grep run` with a kind of node and no pattern.
  - The code holds strings that look like one, `new RegExp(...)`, division, and a regular expression inside a comment.
- **T08.** Every call of the plain function `wrap` whose last argument is the name `last` on its own, however many arguments come before it. So `wrap(last)` and `wrap(last, last)` count.
  - The reference is `ast-grep scan` with a rule.
  - Record what `ast-grep run` with a pattern such as `wrap($$$A, last)` matches.
  - The code holds `wrap(last, 1)`, `wrap(last.next)`, `wrap(lastly)` and `wrap(...last)`. The code also holds method calls and `wrapAll(last)`.
- **T09.** Every `var` statement that declares exactly one variable, at any depth. The statement may have a value or not, and a semicolon or not.
  - The reference is `ast-grep scan` with a rule that asks for a statement with no second variable.
  - The code holds `var` statements with two or more variables, in each shape. The code also holds a `var` in the head of each kind of `for` loop, and `let` and `const` statements.
  - Say in the wording whether a `var` in the head of a `for` loop counts.

### `kihon-outline`

Its `code` sentence says that the files under `src` are JavaScript and TypeScript, and that every file counts. Its `set.json` also holds these two lines, word for word:

- `"form": "One line in \`answer.txt\`, in the form \`ast-grep run ...\`, \`ast-grep scan --inline-rules '...' ...\` or \`ast-grep outline ... src\`."`
- `"graded": "It is graded on what it matches. For \`outline\`, a match is each top-level item that it lists. It must match every piece of code the task describes, once each, and nothing else."`

So a student may answer with any of the three subcommands, and the wording names none. Each reference answer is `ast-grep outline`.

- **T01.** Every top-level declaration that a file of `src` exports with `export` written in front of it. Such declarations are functions, classes, constants and variables, in the JavaScript files and in the TypeScript files.
  - The reference is `ast-grep outline src` with no flag.
  - Find what the reference lists for `export default`, for `export { name }` lists, for re-exports such as `export * from "./x.js"`, and for declarations with no `export`.
  - Then word the kata so that the reference is right, and say each of those cases in the wording.
- **T02.** Every interface and every type alias declared at the top level of a TypeScript file, exported or not.
  - The reference is `ast-grep outline` with the flags that it needs.
  - The code holds a class, an enum, and a function whose name starts with `Shape`.
  - The code also holds interfaces and type aliases inside a namespace or a function, which are not at the top level.
- **T03.** Every enum declared at the top level of a TypeScript file, exported or not.
  - A `const enum` counts too, if the tool lists it. Say in the wording which.
  - The reference is `ast-grep outline` with the flags that it needs.
- **T04.** Every top-level `let` declaration of a TypeScript file, exported or not, with a type written or not. A `const` declaration of any shape is not counted.
  - The reference is `ast-grep outline` with the flags that it needs.
  - Find how the tool lists each shape: a `let` and a `const`, each exported or not, each with a type written or not. Record what you find in a table.
  - If no `ast-grep outline` command can pass this kata, say so, show the commands you tried, and drop it.

## What you may open, and what you may not

You learn the tool from three sources and no other:

- what you already know.
- the text of `ast-grep --help`, and of the help of each subcommand.
- the binary, run on code of your own in a scratch directory outside this repository.

In this repository you may open these files:

- this note, and everything under your two sets.
- `AGENTS.md`.
- the set `discs/ast-grep/USE/0.51/drills/first`, as an example of the form. Open only its `set.json`, its `tasks.md`, and its code under `marked/src`. Do not open its `reference` or its `README.md`.
- to understand what the build says: `bench/build.py`, `bench/sets.py`, `bench/variants.py`, `runs/ast-grep/USE/2026-11-10-pilot/build.py` and `runs/ast-grep/USE/2026-11-10-pilot/grade.py`.

Open nothing else here. Do not open a guide, a technique, a glossary (`ley.toml`), an `items` directory, a study, a kept bout, a check, another set, or another README. Do not read the history of the repository, and do not search the web.

Some of those files hold answers to katas like these, or say what a student is told about the tool. A kata written by someone who has read them is worth less. If you open a file outside this list, by mistake or because you had to, say so in your record.

## The checks

Run the build from the root of the repository, for each set:

```
python3 bench/build.py "$(which ast-grep)" --set kihon
python3 bench/build.py "$(which ast-grep)" --set kihon-outline
```

The build stops, and says why, unless the reference answer of each kata starts on exactly the marked lines, in each variant.

Three more checks are yours:

1. **No wording names a subcommand, a flag, a rule key or a kind of node.**
2. **Each wording has one reading.**
3. **A first user's first command fails.** For each kata, write down the command that you think a first user would write, and what it matches. Such a command is a judgement. A kata where the first guess passes is still kept, and the record says so.

## Your record

Write the `README.md` of each set in plain words. Look at `AGENTS.md` for how to write here. Give:

- **For each kata:**
  - what it expects, case by case.
  - the first command that a first user would write, and what it matches.
  - the reference answer.
  - each other command that you found passes, with what it uses.
  - the cases that the wording does not settle and the code does not hold.
- **For a dropped kata:** what stops it, and the commands that show it.
- **What you opened and ran:** every file of this repository that you opened, and how you learned what you know of the tool.
- **What you are not sure of.**

When you are done, both builds pass. Your last message says, in a few lines, which katas are kept, which are dropped and why, and what you are not sure of.

*(Written 2026-12-15 by Claude Opus 5.5, for ironblock/Kung-Fu#50. The writer of this note wrote the techniques of the disc, and has read the guides. So the katas and the guides are kept apart by one step, not by two, as for the first set.)*
