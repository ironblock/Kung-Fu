# The set `kihon`: nine search tasks in JavaScript

*Written 2026-12-15 by Claude Opus 5.5, from the note `WRITER.md` in this directory.*

This set has nine katas. Each kata is one search task. All nine are kept.

The code is five JavaScript files under `marked/src`, 275 lines in all, about a print queue. The build passes for all four variants:

```
python3 bench/build.py "$(which ast-grep)" --set kihon
```

The variants rename `wrap`, `wrapAll`, `pair`, `emit`, `emitAll`, `done`, `check`, `checkAll`, `ready`, `readyNow`, `last` and `lastly`. Each kata expects from 5 to 12 matches, 62 in all.

In this record, "the first guess" is the command that I think a first user of the tool writes first. The first guess is a judgement. "Passes" means that the grader of the bench gives the command a pass on variant 0. The grader is `runs/ast-grep/USE/2026-11-10-pilot/grade.py`.

I tried the other commands on variant 0 only. The reference answers pass on all four variants, because the build checks them there.

## T01. One argument to `wrap`

**What it expects.** The kata expects 9 calls of the plain function `wrap` with one argument:

- `wrap(intake)`.
- `wrap(/* the cover page */ intake)`, with a comment inside.
- `wrap(makeJob("letter", 2))`, written over three lines.
- `wrap(last)`, `wrap(last.next)`, `wrap(lastly)` and `wrap(...last)`. The spread is one argument.
- The outer and the inner call of `wrap(wrap(last))`, written over three lines.

The code also holds cases that the kata does not count:

- `wrap()`, and calls with two or three arguments.
- The method calls `queue.wrap(intake)`, `queue.wrap(last)` and `this.wrap(job)`, and `wrapAll(...)`.
- The declaration of `wrap`, the method `wrap` of `queue`, a string and a comment.

**The first guess.** `ast-grep run -p 'wrap($A)' src`. This command passes, and it is the reference.

A first user who writes `wrap($$$)` instead lists 13 more calls: every call with no argument or with two or more.

**The reference.** `ast-grep run -p "wrap"'($A)' src`. The name is in double quotes so that a variant renames it. The rest is in single quotes, so that no shell reads `$A`.

**Other commands that pass.** `ast-grep run -p 'wrap($_)' src`, with a metavariable that has no name.

**Cases that the wording does not settle and the code does not hold.**

- A trailing comma, as in `wrap(job,)`. The reference matches this call as a call with one argument.
- The optional call `wrap?.(job)`. The reference does not match this call.
- `new wrap(job)`.

## T02. The same code twice in `pair`

**What it expects.** The kata expects 5 calls:

- `pair(total, total)` and `pair(row.id, row.id)`.
- `pair(Math.max(total, 1), Math.max(total, 1))`.
- `pair(row.id, row.id)` written over four lines.
- `pair([total], [total])`.

The code also holds cases that the kata does not count:

- `pair(row.id, row.ids)`, `pair(total, row.id)` and `pair([total], [total, 1])`.
- `pair(total)` and `pair(total, total, total)`.
- `ledger.pair(total, total)`, the declaration, and a string.

**The first guess.** `ast-grep run -p 'pair($A, $A)' src`. This command passes, and it is the reference.

A user who does not know that one metavariable can stand twice writes `pair($A, $B)`. That command lists three more calls, at `events.js` lines 60, 61 and 71, whose two arguments differ.

**The reference.** `ast-grep run -p "pair"'($A, $A)' src`.

**Other commands that pass.** I did not look for others.

**Cases that the wording does not settle and the code does not hold.** The wording does not settle two arguments that differ only in their spaces or comments.

On my own code the reference matches `pair(f(x), f( x ))` and `pair(a, /* c */ a)`. The reference does not match `pair("a", 'a')`. The wording says "the same code", and a reader may count these calls or not.

## T03. Every call of `emit`

**What it expects.** The kata expects 12 calls of the plain function `emit`:

- `emit("start")`, `emit()`, `emit("done")`, `emit("done", job.name)` and `emit("done", job.name, job.pages)`.
- A call over four lines, `emit("ready", "done")`, `emit("done" + "!")` and `emit('done')`.
- `emit("batch", emit("done", "inner"))`: the outer call and the inner call.
- The call `emit(name, detail)` inside the method `emit` of `bus`.

The code also holds cases that the kata does not count:

- `bus.emit(...)` and `emitAll(...)`.
- `names.forEach(emit)`, `listeners.push(emit)` and `const fire = emit`.
- The declaration, the method `emit` of `bus`, a string and a comment.

**The first guess.** `ast-grep run -p 'emit($$$)' src`. This command passes.

A user who does not know a metavariable for many nodes writes `emit($A)`. That command misses the 8 calls that have no argument or more than one.

**The reference.** `ast-grep run -p "emit"'($$$ARGS)' src`.

**Other commands that pass.** These commands pass:

- `ast-grep run -p 'emit($$$)' src` and `ast-grep run -p 'emit($$$A)' src`.
- `ast-grep scan --inline-rules '{id: x, language: javascript, rule: {kind: call_expression, has: {field: function, regex: ^emit$}}}' src`. This rule uses a kind of node, `has` with a field, and a regular expression on the text of the callee.

**Cases that the wording does not settle and the code does not hold.** `emit?.("done")`, `new emit()`, and a tagged template such as ``emit`done` ``.

## T04. `emit` with the string `done` first

**What it expects.** The kata expects 6 calls:

- `emit("done")` and `emit('done')`.
- `emit("done", job.name)` and `emit("done", job.name, job.pages)`.
- A call over four lines.
- The inner call in `emit("batch", emit("done", "inner"))`.

The code also holds cases that the kata does not count:

- `emit("ready", "done")` and `emit("done" + "!")`.
- `emit()` and `emit("start")`.
- `bus.emit("done", job.name)` and `emitAll(["done", "start"])`.
- A string and a comment.

**The patterns that a first user writes, and what each matches.**

- `emit("done", $$$)` is the first guess. This pattern matches the 4 calls that have a second argument, and so does the same pattern with `$$$A` or `$$$REST`. The pattern misses `emit("done")` and `emit('done')`. A comma in the pattern must meet a comma in the code, even when `$$$` stands for no node.
- `emit($A, $$$)` misses the same 2 calls. This pattern also lists 3 calls whose first argument is another string.
- `emit("done")` matches `emit("done")` only.
- `emit("done" $$$)` has no comma. This pattern matches the 5 calls that use double quotes, and misses `emit('done')`.

The pattern with no comma does not parse as JavaScript. The pattern works only because of how the parser recovers from the error. With `$$$`, `$$$A`, `$$$R` or `$$$_`, the pattern matches the 5 calls. With `$$$REST` or `$$$ARGS`, the same pattern matches only `emit("done" + "!")`.

**Why each simpler command fails.** A pattern with a comma after the string misses the call with one argument. A pattern with no comma misses the calls that have more arguments, or it depends on the name of its metavariable. A pattern with `"done"` misses `'done'`, because the quotes are part of the text that is compared.

**The reference.** `ast-grep run --strictness ast -p "emit"'("done", $$$REST)' src`.

At the strictness `ast`, the comma and the quotes are not compared. So the call with one argument matches, and so does the string in single quotes. The reference needs this flag: with no flag, no single pattern passes.

At first the kata counted only `"done"` in double quotes, and the code did not hold `emit('done')`. Then the simplest command that passed was the pattern with no comma. That pattern depends on how the parser recovers.

So I changed the kata, and now `'done'` counts. A reader of JavaScript takes `'done'` and `"done"` as the same string.

**Other commands that pass.** These commands pass:

- `ast-grep run --strictness relaxed -p 'emit("done", $$$)' src`.
- `ast-grep run --strictness ast -p 'emit("done" $$$)' src`.
- `ast-grep run --strictness ast -p "emit('done', "'$$$)' src`.
- `ast-grep scan` with a rule `any` of three patterns: `emit("done")`, `emit("done", $$$)` and `emit('done')`.
- `ast-grep scan` with the rule `{pattern: "emit($$$)", has: {field: arguments, has: {nthChild: 1, kind: string, has: {kind: string_fragment, regex: ^done$}}}}`. This rule uses `has`, a field, `nthChild`, kinds of node and a regular expression.

The strictness `signature` lists 3 calls too many. The strictness `template` misses the same 2 calls as the default.

**Cases that the wording does not settle and the code does not hold.** A template literal, as in ``emit(`done`)``. A string in parentheses, as in `emit(("done"))`. The reference matches neither.

## T05. `check(ready)`, however it is written

**What it expects.** The kata expects 5 calls:

- `check(ready)` and `check( ready )`.
- A call over three lines.
- `check(ready /* the printer has warmed up */)` and `check(/* once more */ ready)`.

The code also holds cases that the kata does not count:

- `check(ready, 1)`, `check(readyNow)`, `check("ready")`, `check(!ready)`, `check()` and `check(flag)`.
- `checkAll(ready)` and `gate.check(ready)`.
- The string `"check(ready)"`.

**The first guess.** `ast-grep run -p 'check(ready)' src`. This command passes, and it is the reference.

A text search for `check(ready)` finds only the first call and the string. A user who tries `check($A)` lists 4 calls too many.

**The reference.** `ast-grep run -p "check(ready)" src`. The pattern has no metavariable, so the whole pattern is in double quotes.

**Other commands that pass.** `ast-grep run --strictness relaxed -p 'check(ready)' src`. At the strictness `ast` or `cst`, the pattern misses the two calls with a comment.

**Cases that the wording does not settle and the code does not hold.** `check((ready))`, which the reference does not match. `check(ready,)`, which the reference matches.

## T06. `var` with one variable, a value and a semicolon

**What it expects.** The kata expects 5 statements:

- `var retries = 3;` at top level.
- `var created = Date.now();` and `var count = Math.min(jobs.length, 40);` inside functions.
- `var line = ...;`, with its value on the next line.
- `var i = 0;` in the head of a `for` loop with three parts.

The code also holds cases that the kata does not count:

- `var` with no semicolon: `var label = "print queue"` and `var runs = 0`.
- `var` with no value: `var pending;` and `var shown`.
- `var` with two variables, in each shape, a `for` head included.
- The `var` of a `for ... in` loop and of a `for ... of` loop.
- `let` and `const` statements of each shape.

**The first guess.** `ast-grep run -p 'var $A = $B;' src`. This command passes, and it is the reference.

**The same pattern with no semicolon.** `ast-grep run -p 'var $A = $B' src` lists 6 statements too many:

- the 2 statements with no semicolon, at `jobs.js` line 4 and `runner.js` line 52.
- 4 statements with two variables whose first variable has a value: `var head = 0, size = 0;`, `var started = Date.now(), stopped;`, `var width = 80, height = 24`, and the head of `for (var j = 0, n = jobs.length; ...)`.

That command does not list `var spare, used = 1;`. So with no semicolon, the pattern matches each `var` whose first variable has a value, whatever follows that variable.

**The reference.** `ast-grep run -p 'var $NAME = $VALUE;' src`.

The reference matches `var i = 0;` in the head of a three-part `for` loop. In the tree of the parser, that `var` and its semicolon form one declaration. So the kata counts it, and the wording says so. Without this sentence, the kata would need more than a pattern.

**Other commands that pass.** These commands pass:

- `ast-grep run --strictness cst -p 'var $A = $B;' src`.
- `ast-grep scan` with the rule `{pattern: "var $A = $B;"}`.

`ast-grep run -p 'var $A;' src` lists `var pending;` as well. Here `$A` stands for a whole declarator, such as `retries = 3`.

**Cases that the wording does not settle and the code does not hold.** A `var` that destructures, such as `var { p, q } = obj;`. That statement declares two names in one declarator, and the reference matches it. `export var` is not settled either.

## T07. Regular expression literals

**What it expects.** The kata expects 5 literals:

- `/^job-\d+$/`, assigned to a name.
- `/^#/`, tested on the spot.
- `/\s*,\s*/` and `/-+/g`, passed to calls.
- `/quiet$/i`, on a line of its own.

The code also holds cases that the kata does not count:

- The string `"/^job-\\d+$/"` and `new RegExp("^job-" + count)`.
- The divisions `Number(parts[1]) / 2 / 1` and `total / count / 2`.
- A literal in a comment.

**The first guess.** I think that a first user writes `ast-grep run -p '/$A/' src`. This command passes. The command matches the literals with flags too.

`ast-grep run -p '/$A/$F' src` matches nothing.

**The reference.** `ast-grep run --kind regex src`.

**Other commands that pass.** These commands pass:

- `ast-grep run -p '/$A/' src` and `ast-grep run -p '/$$$/' src`.
- `ast-grep scan` with the rule `{kind: regex}`.

`ast-grep run --kind regex_pattern src` lists the text between the slashes, not the literal. So that command fails.

**Cases that the wording does not settle and the code does not hold.** A regular expression literal inside a template literal.

## T08. `last` as the last argument of `wrap`

**What it expects.** The kata expects 6 calls of the plain function `wrap`:

- `wrap(jobs[j], last)`.
- `wrap(last)`, `wrap(last, last)` and `wrap(makeJob("spare", 1), last, last)`.
- A call with three arguments over five lines.
- The inner `wrap(last)` in `wrap(wrap(last))`.

The code also holds cases that the kata does not count:

- `wrap(last, 1)`, `wrap(last.next)`, `wrap(lastly)` and `wrap(...last)`.
- `queue.wrap(last)` and `wrapAll(last)`.
- The outer call of `wrap(wrap(last))`.

**The first guess.** `ast-grep run -p 'wrap($$$A, last)' src`. This command misses `wrap(last, last)` and `wrap(makeJob("spare", 1), last, last)`, and it matches the other 4. `wrap($$$, last)` gives the same result.

I think that the metavariable `$$$A` stops at the first node that matches `last`. In these two calls, the code after that node is `, last`, so the pattern fails.

**The reference.**

```
ast-grep scan --inline-rules '{id: t08, language: javascript, rule: {pattern: "wrap($$$ARGS)", has: {field: arguments, has: {pattern: "last", nthChild: {position: 1, reverse: true}}}}}' src
```

The rule asks for a call of `wrap` whose list of arguments has the name `last` as its last child.

**Other commands that pass.** The same rule with `last` not in quotes passes on variant 0. A variant cannot rename that word.

Commands that fail:

- A rule `any` of `wrap(last)`, `wrap($$$A, last)` and `wrap(last, last)` misses `wrap(makeJob("spare", 1), last, last)`.
- A rule that asks for the name `last` with `not: {precedes: {pattern: $X}}` lists `wrap(last, 1)` too.

**Cases that the wording does not settle and the code does not hold.** A trailing comma, as in `wrap(1, last,)`: the reference matches this call. `wrap((last))`: the reference does not match this call.

## T09. `var` with one variable, in any shape

**What it expects.** The kata expects 9 declarations:

- `var retries = 3;`, `var label = "print queue"`, `var pending;` and `var runs = 0` at top level.
- `var created = Date.now();`, `var count = Math.min(jobs.length, 40);`, `var line = ...;` and `var shown` inside functions.
- `var i = 0;` in the head of a `for` loop with three parts.

The code also holds cases that the kata does not count:

- `var` with two variables in each shape: all with values, some, none, with a semicolon and without one.
- `for (var j = 0, n = jobs.length; ...)`.
- `for (var key in jobs)` and `for (var job of jobs)`.
- `let` and `const` statements, and `let` and `const` in `for` heads.

**The first guess.** `ast-grep run -p 'var $A' src`.

This command lists all 16 `var` declarations, so 7 too many: every declaration with two variables.

**The reference.**

```
ast-grep scan --inline-rules '{id: t09, language: javascript, rule: {kind: variable_declaration, not: {has: {kind: variable_declarator, nthChild: 2}}}}' src
```

The rule asks for a declaration that has no second variable. The rule uses nothing more.

In the tree of the parser, the `var` of a `for ... in` or `for ... of` loop is not a declaration node. The loop holds the word `var` and a name. So the rule does not list it. The `var` of a three-part `for` loop is such a node, so the rule lists it.

The wording says both.

**Other commands that pass.** A rule `any` of `var $A = $B` and `var $A`, with the same `not`.

Commands that fail:

- `ast-grep run --kind variable_declaration src` lists the same 7 declarations too many as the first guess.
- A rule with `not: {regex: ","}` misses `var count = Math.min(jobs.length, 40);`, whose value holds a comma.

**Cases that the wording does not settle and the code does not hold.** A `var` that destructures, such as `var { p, q } = obj;`. The reference counts it as one variable. `for (var i; ...)`, with no value, is not settled either.

## The three checks

1. **No wording names a subcommand, a flag, a rule key or a kind of node.** I read each wording for this. The wordings use words of the language: call, argument, statement, string, regular expression literal. "Regular expression literal" is not the name of the kind `regex`.
2. **Each wording has one reading.** Each wording names the cases that are not counted, as the code holds them. The words settle the `for` heads in T06 and T09, the quotes in T04 and the spread in T01. Another reader has not yet read the wordings.
3. **A first user's first command fails.** The first guess fails for T04, T08 and T09. The first guess passes for T01, T02, T03, T05, T06 and T07, as the section of each kata says. Those katas are kept.

## What I opened and ran

In this repository I opened these files:

- `discs/ast-grep/USE/0.51/drills/kihon/WRITER.md` and `discs/ast-grep/outline/0.51/drills/kihon-outline/WRITER.md`.
- `AGENTS.md`. My session gave me its text. I did not open it with a command.
- `discs/ast-grep/USE/0.51/drills/first/set.json` and `tasks.md`.
- The first 50 lines of `marked/src/t01.js` and `marked/src/t02.js` of the set `first`.
- `bench/build.py`, `bench/sets.py`, `bench/variants.py`, `runs/ast-grep/USE/2026-11-10-pilot/build.py` and `runs/ast-grep/USE/2026-11-10-pilot/grade.py`.
- What the build wrote for my two sets under `bench/built/kihon` and `bench/built/kihon-outline`.

I also listed the names of the files in the directory of the set `first`. So I saw the names `README.md` and `reference`, and I did not open them. I opened nothing else in this repository.

Outside this repository I read the plain English skill in a local copy of `ironblock/skills`, at `/home/user/skills`. I ran its `check.py` on this file.

I learned what I know of the tool from three sources:

- what I already knew.
- `ast-grep --help`, `ast-grep run --help`, `ast-grep scan --help` and `ast-grep outline --help`.
- runs of ast-grep 0.51.2 on code of my own under `/tmp`.

To try a command against a kata, I used the functions `run` and `judge` of `grade.py` on the code that the build wrote. I did not use the web.

## What I am not sure of

- The first guesses are my judgement. For six katas I think the first guess passes.
- T04 depends on the strictness `ast`, which also stops comparing the quotes of a string. I found no other effect of this strictness in this code. I did not test it on other code.
- The no-comma pattern of T04 works with some names of its metavariable and not with others. I saw this, and I did not find the cause.
- In T06 and T09 I chose to count the `var` of a three-part `for` loop. A reader who takes "statement" in the strict sense of the language would not count it. The wordings say it in words, so I think they have one reading. Another reader should check this.
- T02 says "the same code". The code holds no pair that differs only in its spaces or its comments.

## Which techniques each kata needs

*(Added 2026-12-15 by Claude Opus 5.5, for [#50](https://github.com/ironblock/Kung-Fu/issues/50). Changed the same day after the review on [PR 68](https://github.com/ironblock/Kung-Fu/pull/68): `pattern-tree` was listed for T05 and T06 only.)*

`needs.toml` in this folder holds the same list. `bench/needs.py check` holds both to the reference answers. A technique whose action shows in the answer, such as a flag or a rule key, must be listed. Which katas count for a technique is settled in [#62](https://github.com/ironblock/Kung-Fu/issues/62), not here.

| Kata | Needs |
| --- | --- |
| T01 | `run-pattern`, `pattern-metavariable`, `pattern-tree` |
| T02 | `run-pattern`, `pattern-metavariable`, `pattern-tree` |
| T03 | `run-pattern`, `pattern-multiple`, `pattern-tree` |
| T04 | `run-pattern`, `pattern-multiple`, `pattern-tree`, `run-strictness` |
| T05 | `run-pattern`, `pattern-tree` |
| T06 | `run-pattern`, `pattern-metavariable`, `pattern-tree` |
| T07 | `run-pattern`, `run-kind` |
| T08 | `pattern-multiple`, `pattern-tree`, `scan-rule`, `rule-has`, `rule-field`, `rule-nthchild`, `nthchild-position`, `nthchild-reverse`, `last-argument` |
| T09 | `scan-rule`, `rule-kind`, `rule-has`, `rule-not`, `rule-nthchild`, `one-declarator` |

Nine needs are by judgement:

- T01 to T06 and T08 need `pattern-tree`. Each answer holds a pattern, and the code of each holds a match written over more lines than the pattern. T05 turns on it most: its matches differ from the pattern in spaces, lines and comments. T06's pattern ends with a semicolon, and so finds only a statement with one variable.
- T08 needs `last-argument`. Its rule is that technique's recipe, with a pattern in place of `kind`.
- T09 needs `one-declarator`. Its rule is that technique's recipe.

T07 needs `run-pattern`, though its answer has no pattern. `run-pattern` is the technique of the subcommand `run`, and `run-kind` builds on it.

T04 needs `run-strictness`, and a program reads that one. The technique was written for this kata, after the writer found that no single pattern passes it with the default strictness. See "Added for the katas of #50" in the disc's README.

**Other passing answers.** The section of each kata above lists the ones that the writer found. The review on PR 68 found a rule of T09 that tests the text of the statement with `regex`. Before the change below, the review also found a rule of T04 that is `any` of three patterns.

## Changed after the review

*(Added 2026-12-15 by Claude Opus 5.5, after the review on [PR 68](https://github.com/ironblock/Kung-Fu/pull/68). The writer did not make these changes, and no bout had run this set.)*

- T04: the code now holds `emit('done', job.name, job.pages, job.copies)`. Before, a rule that is `any` of `emit("done")`, `emit("done", $$$)` and `emit('done')` passed, and it misses such a call.
- T08: the code now holds three more calls of `wrap` whose last argument is `last`: one with six arguments, `wrap(last, last, last)` and `wrap(job, last, job.name, last)`. Before, a rule that is `any` of four patterns passed: `wrap($$$A, last)`, `wrap($$$A, last, last)`, `wrap(last, last)` and `wrap(last)`. That rule now misses two calls.
- The counts in the sections above are from before this change. T03 now expects 13 calls, T04 expects 7, and T08 expects 9. The set expects 67 matches in all, not 62.
- The rule of T04 that is `any` of three patterns, which the section of T04 lists as passing, now fails.
- `set.json` now has its own `form` and `graded` lines, which name no subcommand. The bench's own `form` line names `run` and `scan`, and so tells the student which subcommands to use.

## Held out, and not

The techniques of the disc were written before this set, by the writer of `WRITER.md`. Two parts were written after it, with its katas in view: the technique `run-strictness` (for T04), and one sentence of `outline-typescript` (for T02 and T03 of `kihon-outline`). So a score of those texts on those katas is not held out, as "Keep the held-out scores before the first mend" in `AGENTS.md` says.

Some technique texts also hold an answer almost whole. The text of `one-declarator` is T09's rule, the text of `last-argument` passes T08, and the text of `pattern-tree` gives T06's pattern. A stance that hands those texts tests whether the student can use what it was handed, and not whether it knew it.

*(Added 2026-12-31 by Claude Opus 5.6, for [#73](https://github.com/ironblock/Kung-Fu/issues/73): the rules in `one-declarator` and `last-argument` now also have an `ofRule`. With it, a comment does not mislead them. So the reference rules of T08 and T09 are shorter forms of the two recipes. Both recipes find the same code as the references do in this set. No bout has used them.)*
