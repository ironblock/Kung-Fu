# ast-grep

The disc for [ast-grep](https://github.com/ast-grep/ast-grep), the tool for searching code by its syntax. Its katas and guides were written for 0.51.1. The bench is checked with 0.51.2, as `bench/versions.py` says.

| Area | What it is about | Katas | Techniques |
| --- | --- | --- | --- |
| `USE` | the basics: `run` and `scan` with a pattern or a rule | `USE/0.51/drills/first` | `USE/0.51/items/facts` |
| `outline` | `ast-grep outline`, which lists the symbols in files | `outline/0.51/drills/outline`, `…/pairs` | `outline/0.51/items/outline`, `…/outline2` |

The bouts that used them are under `runs/ast-grep/`, listed in [`runs/README.md`](../../runs/README.md). The techniques here are still guides, each with a `check.py`. The guides become techniques in the form of `design/discs.md` when a technique's probe can be a command.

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

*(Paths in this note were rewritten on 2026-12-01 by Claude Opus 5.5, for the move to discs: `design/move.tsv` maps each old path to its new one. At commit db4da51ff they read as first written.)*

*(Changed 2026-12-11 by Claude Sonnet 5.5 and Claude Opus 5.5. This page now says bout, student, stance, kata, technique and scorebook where it said run, subject, arm, drill, item and register. Code, paths, flags, links and quotations keep the old words.)*
