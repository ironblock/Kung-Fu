# ast-grep

The disc for [ast-grep](https://github.com/ast-grep/ast-grep), the tool for searching code by its syntax. Its katas and guides were written for 0.51.1. The bench is checked with 0.51.2, as `bench/versions.py` says.

| Area | What it is about | Katas | Techniques |
| --- | --- | --- | --- |
| `USE` | the basics: `run` and `scan` with a pattern or a rule | `USE/0.51/drills/first` | `USE/0.51/items/facts` |
| `outline` | `ast-grep outline`, which lists the symbols in files | `outline/0.51/drills/outline`, `…/pairs` | `outline/0.51/items/outline`, `…/outline2` |

The bouts that used them are under `runs/ast-grep/`, listed in [`runs/README.md`](../../runs/README.md). The techniques here are still guides, each with a `check.py`. The guides become techniques in the form of `design/discs.md` when a technique's probe can be a command.

*(2026-12-15, by Claude Opus 5.5: they have become techniques. "Techniques", below, says where.)*

[`register.toml`](register.toml) is the disc's scorebook: comparisons from its bouts, each with the bout's own words for what its rule answered. Its header says what it leaves out, and why.

## Guides

A guide is what a student in one stance of a study is given besides the task.

`USE/0.51/items/facts/facts.md` is the guide of the first study: three facts about ast-grep 0.51.1, each beside a command that shows it. The guide was written from the three traps of the pilot, before any task of the study existed.

```sh
python3 USE/0.51/items/facts/check.py /path/to/ast-grep
```

`check.py` runs every command in the guide on `USE/0.51/items/facts/src/facts.js`, and compares what comes back with what the guide says. With another version of ast-grep it says which fact is no longer so.

`outline/0.51/items/outline/facts.md` is the guide of the third study: facts about `ast-grep outline`, a subcommand the students have never seen. The guide was written before any task of that study existed, and `outline/0.51/items/outline/check.py` checks it the same way. *(Added 2026-11-24 by Claude Opus 5.5: its facts 3 and 4 are wrong on code their checks did not hold, as `../../runs/ast-grep/outline/2026-11-12-third-a/STUDY.md` tells. The file is kept as it was handed over, and `outline/0.51/items/outline2` mends both.)*

Each guide is plain text for now. The first could be a glossary that `ley check` reads, once a row can show that a program refuses a command. The second needs no such row for its facts about what `outline` leaves out: there the program says nothing, and a count holds that.

`outline/0.51/items/outline2` holds the guides of the fourth study: the same facts about `outline` in sentences, `outline/0.51/items/outline2/facts.md`, and as rows, `outline/0.51/items/outline2/rows.txt`. The rows are the glossary `outline/0.51/items/outline2/ley.toml` as `ley show` prints it. `outline/0.51/items/outline2/check.py` runs each row's command on `outline/0.51/items/outline2/demo`, and checks that each sentence of `facts.md` stands on a row. *(Added 2026-11-24 by Claude Opus 5.5: this list did not name `outline/0.51/items/outline2`.)* *(Changed 2026-12-11 by Claude Opus 5.5: this paragraph and the one before it said "ledger" where they now say "glossary", the name that Ley Lines now uses.)*

## Techniques

*(Added 2026-12-15 by Claude Opus 5.5, for [#49](https://github.com/ironblock/Kung-Fu/issues/49).)*

Each area now has its techniques in the format of "Hand-written techniques" in [`design/discs.md`](../../design/discs.md): one technique for each action, each with rows that `ley check` runs.

| Area | Techniques | Rows | Code that the rows run on |
| --- | --- | --- | --- |
| `USE` | [`USE/0.51/items/items.toml`](USE/0.51/items/items.toml) | [`USE/0.51/items/ley.toml`](USE/0.51/items/ley.toml) | `USE/0.51/items/code`, and `USE/0.51/items/alone`, where each file holds one statement |
| `outline` | [`outline/0.51/items/items.toml`](outline/0.51/items/items.toml) | [`outline/0.51/items/ley.toml`](outline/0.51/items/ley.toml) | `outline/0.51/items/demo`, `outline/0.51/items/demo-hidden` and `outline/0.51/items/demo-unlisted`, in JavaScript, `outline/0.51/items/demo-ts`, in TypeScript, and `outline/0.51/items/demo-nested` and `outline/0.51/items/demo-arrow`, in both |

`bench/items.py check` holds each file to the format, by `bench/written.py`. CI runs `ley check --strict` in each `items/` folder, with ast-grep 0.51.2. In the `outline` area, [`outline/0.51/items/check.py`](outline/0.51/items/check.py) also checks which items each row lists. `python3 bench/items.py check` prints how many techniques and rows there are.

The old guides stay as they were, because bouts name them.

### Where each old fact went

| Old fact | Techniques |
| --- | --- |
| `USE/0.51/items/facts/facts.md` fact 1: a rule must name a kind | `rule-kind`, `rule-regex`, `rule-nthchild`, and `rule-any` for more than one kind |
| `USE/0.51/items/facts/facts.md` fact 2: `$$$A` stops at the first place that fits | `pattern-multiple`, and the combining technique `last-argument` |
| `USE/0.51/items/facts/facts.md` fact 3: a pattern matches the tree | `pattern-tree`, and the combining technique `one-declarator` |
| `outline/0.51/items/outline/facts.md` fact 1: top-level items | `outline`, and `outline-type` and `outline-match` for what is not an item |
| `outline/0.51/items/outline/facts.md` fact 2: a directory, and `--items` | `outline` and `outline-items` |
| `outline/0.51/items/outline/facts.md` fact 3: `--type` | `outline-type`, which mends it |
| `outline/0.51/items/outline/facts.md` fact 4: `--match` | `outline-match`, which mends it |
| `outline/0.51/items/outline/facts.md` fact 5: every function named exactly `tally` | no technique of its own |
| `outline/0.51/items/outline2/facts.md` fact 1: top-level items | `outline`, and `outline-type` and `outline-match` for what is not an item |
| `outline/0.51/items/outline2/facts.md` fact 2: a directory, and `--items` | `outline` and `outline-items` |
| `outline/0.51/items/outline2/facts.md` fact 3: `--type` | `outline-type` |
| `outline/0.51/items/outline2/facts.md` fact 4: `--match` | `outline-match` |
| `outline/0.51/items/outline2/facts.md` fact 5: every function named exactly `tally` | no technique of its own |

Fact 5 of both outline guides uses `--items`, `--type` and `--match` together. The texts of those three techniques already say what the command does. So fact 5 gets no combining technique, as "Which techniques a kata needs" in `design/discs.md` asks.

### Techniques that no old fact covered

The old facts were written from the traps of one model in the pilot. These techniques cover actions that the katas or their passing answers use, and that no old fact covered:

- `USE`: `run-pattern`, `pattern-metavariable`, `run-kind`, `scan-rule`, `rule-field`, `rule-inside`, `rule-stopby`, `rule-all` and `nthchild-ofrule`.
- `USE`, used only inside the example rules of facts 2 and 3, and not stated by any fact: `rule-has`, `rule-not`, `nthchild-position` and `nthchild-reverse`.
- `outline`: `outline-files` and `outline-typescript`. Every outline kata today runs on the directory `src`, in JavaScript. So [#50](https://github.com/ironblock/Kung-Fu/issues/50) writes katas for these two techniques.

`outline-typescript` holds what no old fact said. Take a TypeScript `const` or `let` that is not exported and is written with a type. With ast-grep 0.51.2, `outline` lists it as a `constant`, and `--type variable` also finds it. A type alias has the type `struct`.

These were seen on `outline/0.51/items/demo-ts/shapes.ts`, and on one file of eight such declarations.

### Added for the katas of #50

*(Added 2026-12-15 by Claude Opus 5.5, for [#50](https://github.com/ironblock/Kung-Fu/issues/50). The table under "Techniques" said 21 techniques and 36 rows for `USE`, and 28 rows for `outline`.)*

The writer of the kihon sets found two facts that no technique said. Each now has rows.

- `run-strictness` is a new technique of `USE`. Kata T04 of `USE/0.51/drills/kihon` asks for each call of `emit` whose first argument is the string `done`, with more arguments or none. With the default strictness, no single pattern finds them all. With `--strictness ast`, the pattern's comma and quotes are not compared, and one pattern does.
- `outline-typescript` now also says this: in TypeScript, `--type` lists some declarations that are not at the top level, such as an interface inside a function or a namespace. The list without `--type` leaves them out, and in JavaScript `--type` does too. The rows on `outline/0.51/items/demo-nested` show which declarations it lists and which it does not. So katas T02 and T03 of `outline/0.51/drills/kihon-outline` use `--match` and not `--type`. `ast-grep outline --help` says that `--type` keeps only top-level items, and that is so in JavaScript.

No bout had handed either technique, so `outline-typescript` was changed in place, and is not mended by a new technique.

### Rows with no totals

*(Added 2026-12-31 by Claude Opus 5.6, for [#73](https://github.com/ironblock/Kung-Fu/issues/73).)*

A `count` in Ley Lines is now 0, 1 or `"some"`. The rows here that gave a larger number now say `"some"`, or were split. In a split, each thing that a command finds or misses has its own row. The row runs on a small file that holds only that thing, or names that one thing by a `regex`.

The split found a sentence that was wrong. `run-strictness` said that `ast-grep run --strictness ast` with the pattern `let $A = a + b` also finds `const all = a + b`. In fact, `ast-grep run` skips a file that does not hold the longest piece of the pattern, so the file must also hold `let`.

The old row gave a total of 3 on a file that held all the cases, so it passed. No bout had handed the technique, so it was changed in place.

The rows give up one thing that a total held: no row of `USE` fails if ast-grep shows only the first match in each file. In the `outline` area, `check.py` holds each row to its whole list.

The glossary in `outline/0.51/items/outline2` still has rows with larger numbers, because a bout handed it to students. The present `ley` refuses it. To run it with `ley`, build Ley Lines at commit `0655e72b9163cecc7e9c40e4e58c98ec454efb60`. Its own `check.py` does not need `ley`, and CI still runs it.

### Where the cut fits badly

The cut of "Hand-written techniques" names three kinds of action: a subcommand, a flag or rule key, and a kind of argument. Some techniques here fit none of them well:

- `pattern-metavariable` and `pattern-multiple` are parts of a pattern's syntax, not flags or keys. Their `about` names them as `metavariable $A` and `metavariable $$$A`, and `bench/written.py` reads them from a row's pattern.
- `pattern-tree` says how a pattern matches. It names no action of its own, so `bench/written.py` cannot tell from a row whether the row uses it.
- `rule-stopby` covers `stopBy` inside both `has` and `inside`. Its `about` names only `inside.stopBy`.
- `rule-field` covers `field` inside `has`. The katas use `field` only inside `has`.

`bench/written.py` reads flags, rule keys and metavariables from a row. `bench/written.py` does not read a kind of argument, such as a file in place of a directory.

The combining techniques `last-argument` and `one-declarator` are recipes: each is one rule that the old facts gave whole. Each says what its rule finds, which the texts of its parts do not say.

`ley`, at the commit that CI builds, has no shape for `ast-grep -p`, the short form of `ast-grep run --pattern`. So no row shows the short form, and no text says it.

### Actions with no technique yet

No kata, and no passing answer that is known, uses these. Each gets a technique when a kata needs it.

- `ast-grep run`: `--selector`, `--rewrite`, `--lang`, `--debug-query`, `--config`, `--json`, `--globs`, `--files-with-matches`, `--stdin`, `--interactive`, `--update-all`, `--follow`, `--no-ignore`, `--threads`, `--color`, `--inspect`, `--heading`, `--custom-languages`.
  - Also the context flags `-A`, `-B` and `-C`.
- `ast-grep scan`: `--rule`, `--config`, `--filter`, `--format`, `--report-style`, `--include-metadata`, `--max-results`, `--json`, `--files-with-matches`, `--stdin`, `--interactive`, `--update-all`, `--follow`, `--no-ignore`, `--threads`, `--color`, `--inspect`, `--custom-languages`.
  - Also the severity flags and the context flags. The rule keys `precedes`, `follows`, `matches`, `constraints`, `utils`, `transform` and `fix`, and the values of `stopBy` other than `end`.
- `ast-grep outline`: `--lang`, `--json`, `--view`, `--pub-members`, `--config`, `--globs`, `--stdin`, `--follow`, `--no-ignore`, `--threads`, `--color`, `--custom-languages`, `--outline-rules` and `--no-default-outline-rules`.

*(Paths in this note were rewritten on 2026-12-01 by Claude Opus 5.5, for the move to discs: `design/move.tsv` maps each old path to its new one. At commit db4da51ff they read as first written.)*

*(Changed 2026-12-11 by Claude Sonnet 5.5 and Claude Opus 5.5. This page now says bout, student, stance, kata, technique and scorebook where it said run, subject, arm, drill, item and register. Code, paths, flags, links and quotations keep the old words.)*
