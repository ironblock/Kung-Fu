# Discs: how Kung Fu is laid out

Written by Claude Opus 5.5 on 2026-11-26, from the maintainer's design in conversation, for the maintainer's read before anything moved. *(2026-12-01: the move is done, but for the scorebooks. "How the move is done" says what was done, and what is left.)*

## Why

Until now the repository was a lab notebook. The repository was built fast, in public, in dated steps. Its history is the record of what was written down before each bout and what came after. Two theories of where files live followed one another, and neither was written down.

Up to 2026-11-13 a thing lived by its kind: tools, task sets, guides and studies each had a folder. After that, each bout made things of its own and kept them in its folder. So today `bench/runs` holds both the evidence and things that last, and 55,070 of the 57,337 files.

This note keeps the history as it is, and makes one turn. Everything Kung Fu would hand a model, and the tests of it, moves into **discs**. The record of each bout moves into **runs**, in the same shape. The instrument stays in **bench**.

## Three kinds of thing

| Kind | What it is | Where |
| --- | --- | --- |
| Source | What is handed to a model, the katas that test it, the scorebook, and the instrument | `discs/`, `bench/` |
| Evidence | Each bout's note, config, attempts and grades. It cannot be made again: a model answers differently each time. It is never edited, except by a dated line. | `runs/` |
| Disposable | Boxes, caches, built files | nowhere: they are ignored today |

An installed Kung Fu would hold `discs/` and the glossary, and leave out `runs/` and `bench/`.

## The glossary

A word has one meaning here. The glossary is `ley.toml` at the root, a file that Ley Lines reads. `ley show disc` prints what the word means and who said so, and a row with a command shows where the thing lives. These are its first words. *(Changed 2026-12-11 by Claude Opus 5.5. This said: "The glossary is a Ley Lines ledger, `ley.toml` at the root: …". Ley Lines now calls such a file a glossary, so seven places below say "glossary" where they said "ledger".)*

| Word | Meaning |
| --- | --- |
| **disc** | Everything Kung Fu holds for one target: what a model must be told to use it, the katas that test that, and the scorebook. In the film the maintainer named, the operator loads a skill from a disc. |
| **target** | What a disc is about: a tool or a library. |
| **area** | A part of a target with katas and techniques of its own, such as `outline` or `camera`. |
| **USE** | The area every disc has: the basics a model needs before any other area. |
| **version** | The version of the target that an area's katas and techniques were written for. |
| **technique** | One thing handed to a model: one note or recipe, with an id, what it is about, who wrote it, and the tests kept for it. Its range is kept beside it, in `ranges.toml`: see "Ranges", below. Its format is under "Techniques", below. |
| **kata** | One test case: an ask, a referee, a reference answer, and wrong answers the referee must fail. |
| **referee** | The test that grades a kata's answer. |
| **scorebook** | For one disc: comparisons from its bouts, each with the bout's own words for what its rule answered. Its header says which comparisons it leaves out, and why. *(Changed 2026-12-03 by Claude Opus 5.5. This said: "For one disc: which items a model needs, in which setting, at which versions, and the runs that show it." A comparison and its answer do not say what a model needs, and 70 of the 98 entries in the scorebooks find no difference as large as the one that would matter, or cannot tell.)* |
| **operator** | Whatever puts techniques in front of a model: the bench, a harness, later Ley Lines' delivery. |
| **student** | The model under test, in a bout. |
| **stance** | One way of running katas, which differs from the others in what the student is given. |
| **bout** | One experiment as it was written down and done: its note, its config, its attempts. |
| **sifu** | The stronger model, used as the student in a bout that shows each kata can be done with what a stance gives. |
| **outcome** | What a bout's rule answered: shown, no difference, or cannot tell. |
| **finding** | An effect shown twice, as `AGENTS.md` defines it. |
| **gives** | What a stance hands the reader. The patch bout called this "holds". |

Words that are not used, because they mean too much:

| Word | Why | Say instead |
| --- | --- | --- |
| task | a test case here, and anything at all elsewhere | kata, or disc |
| holds | Ley Lines' word for a row whose command still shows its count | gives |
| result | Ley Lines' word for one line or match a command prints | outcome |
| training | changing a model's weights | for that only |
| program, skill | every program. A Claude skill | disc, technique |

## The tree

```text
README.md            what Kung Fu measures, and its findings, with receipts
AGENTS.md            how to measure
FINDINGS.md          what holds across discs, with receipts
ley.toml             the glossary
discs/
  ast-grep/
    README.md
    register.toml
    USE/0.51/
      items/         the guides, each fact with a command; items.toml later
      drills/<set>/  each set: its drills and the app they run in
    outline/0.51/
  babylon-lite/
    README.md
    register.toml
    camera/1.39/
    scene/1.39/
    animation/1.39/
bench/               the instrument, its self-checks, and the fixture they use
runs/                the evidence, in the shape of discs/
  ast-grep/USE/…
  ast-grep/outline/…
  babylon-lite/camera/…
  babylon-lite/scene/…
  babylon-lite/animation/…
  _across/           runs that belong to no single disc, the parked patch run among them
  _bench/            runs that test the instrument, not a disc
  README.md          every run: date, kind, question, status, outcome
```

Four rules of the tree:

1. **A folder for each axis that owns files: target, area, version.** The other axes are not folders. The model and its setting are keys in the scorebook. The techniques' own versions are their ranges, in `ranges.toml` beside the techniques.

   DefinitelyTyped keeps a library's types at versions in this way. MDN's browser-compat-data does the same: it keeps a scorebook of what works in which browser at which version.
2. **A version folder is made only when something changes.** The folder is named as generally as is true: for the minor version it was written for, as `0.51` or `1.39`. What a technique holds for is the technique's range, below, and not its folder's name.
3. **A bout goes where its katas are.** A bout that spans discs goes under `runs/_across/`, and a bout that tests the instrument under `runs/_bench/`.
4. **A technique a scorebook cites lives in its disc.** The bout that used it keeps its own copy, which is the evidence of what was given.

## The scorebook

One file per disc, `discs/<target>/register.toml`. An entry is one comparison a bout made: one model, in one setting, given something, against something else, on one area at one version, and what the bout's own rule answered. Kung Fu's rules ask that a rule be fixed before its bout. Where a part of one is known to have been fixed later, a comment in the scorebook says so ([#21](https://github.com/ironblock/Kung-Fu/issues/21)). Each scorebook's header says which bouts were read for this, and how. A reader can miss a part, and where a bout's note does not say when a part was fixed, no comment can. *(Changed 2026-12-06 by Claude Fable 5.2. This said: "and what the run's own rule, fixed before its tries, answered." Some comparisons had a part fixed later, and #21 names the ones found first. Changed again that day, as the bouts were read entry by entry. It had said "The entries have not all been read for this.", and then, before the read had reached every bout, "Every entry has been read for this, the last of them on 2026-12-06.")* For example:

```toml
[[comparison]]
area = "camera"
version = "1.39"
model = "Qwen 3.8 27B at 3.00 bits a weight"
setting = "one message, reasoning effort low"
gives = "the merged notes of six writers, with the library's declarations"
texts = ["camera/union"]
against = "the library's declarations alone"
arms = ["union-low", "names-low"]
measure = "pass rate"
outcome = "shown"
way = "for"
says = "| Does the gain survive, rule 6 | `union-low` against `names-low` | +0.43 (+0.28 to +0.59), 15 tasks up and none down: shown: the first passes more |"
runs = ["2026-11-17-effort-ladder"]
```

`outcome` is what the bout's rule answered: shown, no difference, or cannot tell. `way` says which stance a difference favours. `for` means that the difference favours the first stance, the one that `gives` describes, and `against` means that it goes against that stance. A "no difference" carries a `way` too when the rule's own answer names a direction smaller than the size that matters.

`says` is the bout's own words for that answer, quoted from its note. `gives`, `against` and `setting` are the scorebook writer's words for what the bout's note says. The answer is the bout's own, in its own words.

`bench/register.py` holds each scorebook to what it can check:

- Each bout is there, and holds each stance.
- The quoted words are in a note of the bout.
- Each text is in its area's `texts.toml`.

The docstring of `bench/register.py` gives every key. *(2026-12-03, by Claude Opus 5.5: the example and these keys replace the first sketch, which had no `gives`, `arms`, `measure` or `way`, and put the answer and the bout's words in one free `outcome`.)*

*(Added 2026-12-06 by Claude Fable 5.2, at the maintainer's ask:)* The same check holds the front page to the scorebooks. The README's Status names the bouts behind its finding in a table, written by hand after the bouts. The table must be written in one form, which the tool's docstring gives: a row or a number written another way fails, where the check can see it. For each row, every number in its last cell that is written as +0.26 is in a note of the row's bout, and the cell holds no other digit outside its stances' names. Each claim there that names two stances has a comparison of that bout, of those stances, that is shown, for, and whose `says` begins with the claim's numbers. A row that names no stances needs the bout to have one such comparison and no more. Where the paragraph above counts the bouts, the table has that many rows. It cannot tell that a row's words are true. *(Changed 2026-12-07 by Claude Opus 5.5: this also said it cannot tell "that a comparison is of the kind the table's heading names". It now holds each claim that names its stances, and a row's first claim, to that kind: notes or other texts built from techniques, beside the bare declarations, against those declarations alone, by pass rate. It holds the Status section to name every pair of stances of that kind that a scorebook gives, whatever its rule answered, outside a dated change note, and to name in a row of the table each such pair whose rule showed the gain. It refuses a table with neither a blank line nor the heading above it. It refuses in the section a second table's line of dashes, and a line that holds a "<" that may open HTML, a fence or "]:", as a link definition does, or that is indented by four columns or more, or is a heading, a heading's underline or a break, or begins as a quote or a list item, even inside a paragraph. It refuses a "*(" that does not open a change note in the forms its docstring gives, a real date among them, and a ")*" that closes none. It reads the section's words as prose, not as a viewer sees them, so words that Markdown shows another way or not at all, as a link's address, can still name a pair. It knows the kind only by the scorebook writer's words. So the scorebook check holds every entry with `texts` to the forms of `gives`, `against` and `measure` that the docstring gives, and an entry of that kind with no `texts` is missed. An entry of that kind worded in another of those forms is missed too, as one whose `against` is "the bare declarations and none of the notes". `register.py selfcheck` tries both checks on made-up scorebooks and front pages.)* *(Changed 2026-12-10 by Claude Opus 5.5: this paragraph said that the check "does not see a table written as HTML". Since 2026-12-07, by its rule on "<", the check refuses a table written as HTML in the section. Since 2026-12-08 it also allows only a few kinds of line there, as its docstring says. It now takes a link's address out before it looks for a pair of stances. So a link's address names nothing, though the note of 2026-12-07 says that it can. That note gives the check as it was on that day. The paragraph on `outcome`, `says` and `bench/register.py` was put in shorter sentences and a list, with no claim changed.)*

## Techniques

Settled 2026-12-01 by Claude Opus 5.5, for [#5](https://github.com/ironblock/Kung-Fu/issues/5), before the move, so that no technique moves twice. It follows the four recommendations of the plan the maintainer agreed to that day, and says where it falls short of one.

**What a technique is.** One note, or one recipe, in the words a writer, merger, editor or mender left it. Two lists that hold the same words hold the same technique. A note that was rewritten is a new technique, which names the one it mends.

**Where techniques are.** One file for each area and version, `discs/<target>/<area>/<version>/items/items.toml`, each technique a `[[item]]` block, as a Ley Lines glossary is written. Beside it, `texts.toml` holds each text rendered from a list of notes: its title, and the ids of its techniques in order. `bench/notes.py` renders a text from its techniques, as it rendered every one of them.

The three areas of Babylon Lite are there now. The files of these areas are new, in their final place, so the move does not move them.

| Field | What it is |
| --- | --- |
| `id` | Given once, and never given again. Below says how. |
| `text` | A note's words. A recipe has `goal`, `steps` and `without` instead. |
| `about` | The library file its writer said it is about. |
| `probes` | Each test kept in the repository that a list gave for these words, by path. The animation merge's tests are byte-for-byte copies of its writers', and are named too: they are the files `2026-11-19-notes-at-pins` ran. |
| `fails_if` | What its writer said its test would show, were the note false. The test itself may be gone: see "A note with no test kept". |
| `seen_at` | Where in the library's code a writer with no tests read it. |
| `checked`, `checked_why` | The verdict of the bout's checker on a writer's note, `holds`, `wider` or `false`, and its reason, from the writer's `CHECK.json`. |
| `by`, `run`, `on` | Who made it, in which bout, on which day. A writer is named as its bout names it, as `fw-1` or `an-2`. A merger, editor or mender is that bout's. |
| `mends` | The technique it rewrites. |
| `notes` | What the camera merge's edit recorded of it: `edited`, then the second and third checks. |
| `[[item.merged]]` | Each pass that took it into a list from writers' notes, with that pass's own `from`, the notes it took to say this, and `votes`, as the pass gave them. A source that a mender rewrote is named by its rewrite, which is what the merge read. |

Some fields of the lists are not kept, because they follow from others:

- `kind`, on a note of a merge or of the mend. The `kind` is `tested` when a writer who tested gave one of its sources, and `read` when none did. `convert` checks it as it goes.
- `mended`, on a note of a mended list. The field marks a rewrite of the writer's note in the same place, and the technique's `mends` names that note.
- `mended` and `was`, on a note of the mend. `mended` is the letter of a ticket, and the technique's `probes` names the ticket's test. `was` gives the words that the ticket rewrote, and the technique's `mends` names the technique that holds them.

**Ids.** A writer's note that has an id of its own is the writer and that id: `fw1-n01`. A note of the animation writers, which have none, is named by its test's file: `manager-not-tied-to-scene`. Where another note's test has the same name, the writer goes in front.

Where one writer's two notes share a test, the second also gets a number: `an2-exports`, `an2-exports-2`. A mender's rewrite of a writer's note is that note's id and `-mended`. A note made by a later pass is the pass and its place: `edit-05`, `mend-10`. Where an id made so is taken, `-2`, then `-3`, follows it.

`convert` keeps the id each technique already has, and stops rather than lose one, so a new list cannot rename a technique.

These ids are less than the recommendation, which was a short readable name for each. Only the animation notes have one, from their tests. The 542 techniques of the camera and the scene have ids made of who made them and a number.

Naming each by hand would be writing new words about each, and it was not done. A readable name can be added beside an id later. The id does not change.

**A note with no test kept** is kept, with who made it and when, as a Ley Lines definition is. There are two kinds:
- **A writer's note whose test went to its rewrite:** 39 of the camera and 38 of the scene. The bouts' READMEs say that each mender extended the writer's test. So the file tests the rewrite. fw-1's `n01.test.ts` tests a pinch, which only the rewrite names.
- **A note of a writer who only read the code:** 164 of the camera. Their checker tested the lists by topic, in `writers/fw-{4,5,6}/audit/`, not by note, so no technique names those tests. Each such note has its checker's verdict.

So `probes` says which words a kept test stands behind. `probes` does not say whether anyone tested a note.

**A technique becomes a Ley Lines row** once Ley Lines has a row whose command passes or fails ([Ley-Lines#3](https://github.com/ironblock/Ley-Lines/issues/3)). Its `probes` would be that command.

**What was converted.** `bench/items.py convert` read these lists under `bench/runs`, in the order they were made:

- the six camera writers, and the three mended lists.
- the camera merge.
- the edit of it, which its README says no student was handed.
- the mend of `2026-11-18-mended-notes`.
- the four scene writers, and their mended lists.
- the three animation writers, and their merge.

**What was not converted, and why:**

- **The mend's three drafts,** under `2026-11-18-mended-notes/mend/passes/`. `mend/facts.json` is their outcome.
- **The ast-grep guides.** Each holds facts with a command its `check.py` runs. Such a fact becomes a technique when a technique's probe can be a command ([Ley-Lines#3](https://github.com/ironblock/Ley-Lines/issues/3)). Until then, each guide moves whole into its disc's `items/`.
- **Glossaries that hold notes as rows.** The six glossaries under `2026-11-15-reader/guides/` were handed over as `camera-ledger.toml` by the reader and text-only bouts. The glossaries of rounds `r5` and `r6` of `2026-11-14-map-rules` were written there. Their `is` rows are notes, beside rows with commands.

  A bout's glossary is handed whole, so its rows become techniques for the same reason, and at the same time.
- **Glossaries of commands alone:** those of `2026-11-14-map-camera`, of rounds `r1` to `r4` and `r7` of `2026-11-14-map-rules`, and its `hand/` glossaries. Each row is a fact with a command, as in the ast-grep guides, for the same reason.
- **The animation notes at seven commits,** in `2026-11-19-notes-at-pins`: `ley-rows.toml`, 134 rows with commands, and `pins/*.json`, each note's state at each commit. Both name the merge's notes by their place in it, `n1` to `n67`. The files are the evidence for the notes' ranges, and are mapped to technique ids with [#8](https://github.com/ironblock/Kung-Fu/issues/8).
- **The tests of findings:** the camera merge's edit's `CHECK*.json` and the tests in its `check*/`, and the readers' tests in the mend's `reach/`. Each tests a checker's or a reader's finding about a note, not the note's own words. So none is named as a note's test, and their verdicts are not yet carried onto techniques.

**What the conversion found.** `convert` prints the first two of these as it runs, and stops unless the next three hold. The last sentences, on the notes judged false, were read from the techniques afterwards.

- **The camera merge made no new words.** Of its 78 notes, 55 are a writer's note and 23 a mender's rewrite, word for word. All 67 of the animation merge's are a writer's note.

  The edit made 67 new notes and kept 10. The mend made 8 and kept 74.
- **The counts:**

  | Area | Techniques | With a test kept | With a checker's verdict |
  | --- | --- | --- | --- |
  | camera | 406 | 203 | 292 |
  | scene | 136 | 98 | 98 |
  | animation | 156 | 156 | 0 |

- **A mended list holds its writer's notes, as many and in the writer's order.** Only the notes it marks are new words.
- **Each of the mend's seven tickets has a test, and each test is on the notes of its ticket.** Ticket a was split into two notes, so both halves rewrite the same note and share its test.
- **The checkers' verdicts:** each writer's `CHECK.json` judges each of its notes once. Eight camera notes were judged false.

  One, `fw3-n38`, was rewritten. Seven are notes of writers who only read the code. None of the eight is a source of any merge, edit or mend.

**The check.** `bench/items.py check` makes the techniques again from the bouts' lists. It keeps their ids. It compares them with the files under `discs/`, byte for byte, so a field changed by hand fails it.

It then builds each text from its techniques and compares it with each file that holds it, byte for byte: 23 texts, in 36 files. It also compares it with the size and SHA-256 sum that each bout's `run.json` gives, 39 in all. Every text a bout keeps under `texts/` must be one of them, and every test a technique names must be there.

One kind of text is let off, from 2026-12-07. A bout of no one target may hand over a text that is not about a disc's target. The glossaries of a made-up project in `runs/_across/2026-12-07-glossary` are such texts.

`check` looks only at a text that is a `.md` file. `check` lets such a text off when all of these hold:

- the bout and the text are under `runs/_across` or `runs/_bench`.
- the bout's `run.json` says what made the text, in a key `made`.
- no technique builds the text.

`check` holds such a text to the size and sum that its `run.json` records, and to nothing else.

A bout of a target has no such leave. CI runs it, and `convert` writes nothing that does not pass it. The attempts' `sent.md` files hold the texts as they were sent. `check` does not read them.

`check` keeps the ids it finds, so an id renamed by hand everywhere it appears passes it. Such a rename shows in git.

**A technique's range** is not a field of the technique. The range is kept beside `items.toml`, in `ranges.toml`: see "Ranges", below. After the move, the paths in `probes`, in each text's `files`, and in the lists of `items.py` are rewritten. They are rewritten from the same map as every other path.

## Ranges

Tracked in [#8](https://github.com/ironblock/Kung-Fu/issues/8).

The worthier part of a version is not its name but its range: the versions of the target at which a technique is true. Each technique with a probe carries one. A technique with no probe has no range, since nothing shows at which versions it is true.

- **Its earliest known version, and its latest.** Each is the furthest version at which the item's probe was run and passed.
- **Whether each end was seen.** An end is seen when the probe was run at the next version past it and differed there: it ran, and an assertion failed. Otherwise it is only as far as anyone has looked.
- **The versions it was checked at,** each with the outcome: holds, differs, or could not run.

**Where it is kept, from 2026-12-07.** `discs/<target>/<area>/<version>/items/ranges.toml` has one range for each technique that names a probe. `bench/ranges.py table` makes it from a bout's results file, and `bench/ranges.py check` makes it again and compares, so the table cannot drift from the bout.

[`bench/README.md`](../bench/README.md) gives each key. The order of a target's releases is written once, in `discs/<target>/versions.toml`, so no program has to assume how a target numbers them.

A range is kept beside `items.toml` and not in it, for two reasons. `items.py check` holds `items.toml` to the bouts' lists byte for byte. And a range comes from another source and moves more often.

**What the first full bout showed.** [`runs/babylon-lite/animation/2026-12-06-ranges`](../runs/babylon-lite/animation/2026-12-06-ranges/README.md) ran all 457 techniques with a probe at all 58 releases of Babylon Lite, twice.

- **Ranges are wide.** The median technique holds at 51 of 58 releases in animation, 47 in camera and 38.5 in scene. 449 of the 457 hold at the newest release, ten releases after the one they were written at.
- **Most older ends are not seen.** 276 of the 387 older ends are `could not run`, and for 94 of those the probe's own set-up does not exist yet at that release. So for most techniques `earliest` is only where the probe first runs and holds.

  The technique may have been true before it. The probes would have to reach the library the way a user does before an older end can be trusted.
- **A `differs` end is not always a change in behaviour.** At least 38 of the 111 older `differs` ends are a field or a name that is not there yet. These 38 ends take the form of a failed assertion.
- **A probe that waits by the clock can give two outcomes.** Two scene techniques did, and they are the only two with holes. So the table carries `unsteady` for a technique, from a second sweep, and a range from one sweep is not trusted for such a probe. Whether the library is behind their holes is not known: one of them fails more often from 1.40.1 on, where two other techniques stop holding.

**What a range does not yet do.** No tool reads `ranges.toml` to choose techniques for a release, and no disc has been made for another release from it. Seven scene techniques stop holding by 1.43.1, the same way in both sweeps, and an eighth in one sweep. None has been read, so none has a new version.

Each is tracked in an issue that [#8](https://github.com/ironblock/Kung-Fu/issues/8) links to.

Finding the true range is a job that comes back: run each technique's probe at more versions, older and newer, and move its ends. `runs/babylon-lite/animation/2026-11-19-notes-at-pins` did it once, for 67 notes at seven commits of the library. And `2026-12-06-ranges` did it for every technique with a probe at every release.

Ley Lines' `ley since` does the one-sided form of it for a row, back through history. Findings get the same treatment: each carries the earliest bout that showed it, and a later bout can only move that date earlier.

## Where each thing goes

| Now | After |
| --- | --- |
| `bench/sets/first` | `discs/ast-grep/USE/0.51/drills/first` |
| `bench/guides/README.md` | `discs/ast-grep/README.md`, the disc's README |
| `bench/guides/facts` | `discs/ast-grep/USE/0.51/items/facts` |
| `bench/sets/outline`, `bench/sets/pairs` | `discs/ast-grep/outline/0.51/drills/outline`, `…/drills/pairs` |
| `bench/guides/outline`, `bench/guides/outline2` | `discs/ast-grep/outline/0.51/items/outline`, `…/items/outline2` |
| `bench/sets/camera` | `discs/babylon-lite/camera/1.39/drills/camera` |
| the notes the camera bouts gave | `discs/babylon-lite/camera/1.39/items/`, there since 2026-12-01; the bouts keep their own lists and texts |
| `bench/sets/scene` | `discs/babylon-lite/scene/1.39/drills/scene` |
| `bench/sets/animation` | `discs/babylon-lite/animation/1.39/drills/animation` |
| the notes the animation and scene bouts gave | `discs/babylon-lite/animation/1.39/items/` and `…/scene/1.39/items/`, there since 2026-12-01; the bouts keep their own lists and texts |
| `bench/sets/patch` | `runs/_across/2026-11-20-patch/set`, with its bout: the patch work is parked |
| `bench/sets/pair-example` | `bench/fixtures/pair-example`, as the self-check's fixture |
| `pilot/` | `runs/ast-grep/USE/2026-11-10-pilot` |
| `bench/studies/first.md` to `fourth.md` | beside the bout each one planned, as `STUDY.md` |
| `bench/checks/2026-11-13-fourth-a` | `runs/ast-grep/outline/2026-11-13-fourth-a-check`, beside the bout and not in it: a bout's directory holds its stances and nothing else *(2026-12-01: this said `…/2026-11-13-fourth-a/checks`, and the review of the move found that `score.py` and `compare.py` could not read the bout so)* |

The 51 bouts and the pilot, by their own sets and notes:

| Into | Bouts |
| --- | --- |
| `runs/ast-grep/USE/` | the pilot; 2026-11-11 ceiling, first, first-ceiling, first-ceiling-2; 2026-11-12 probe-known, second-a, second-b, second-c, second-ceiling |
| `runs/ast-grep/outline/` | 2026-11-12 third-a, third-b, third-c, their three controls, third-ceiling; 2026-11-13 third-label-a, -b, -c, third-shell, third-shell-ceiling, fourth-a, fourth-ceiling |
| `runs/babylon-lite/camera/` | 2026-11-14 map-camera, map-rules; 2026-11-15 reader, camera-notes, camera-union, screen, text-only; 2026-11-16 one-shot, small-screen; 2026-11-17 effort-ladder; 2026-11-18 mended-notes; 2026-11-19 camera-regrade |
| `runs/babylon-lite/scene/` | 2026-11-15 scene; 2026-11-16 known-case |
| `runs/babylon-lite/animation/` | 2026-11-18 animation, animation-ceiling; 2026-11-19 animation-docs, animation-docs-ceiling, doc-lint, notes-at-pins, probe-payload |
| `runs/_across/` | 2026-11-20 patch, patch-ceiling: parked, with their set |
| `runs/_bench/` | 2026-11-11 check; 2026-11-13 runner-check, runner-check-b, workflow-inner, workflow-smoke |

## How the move is done

Tracked in [#6](https://github.com/ironblock/Kung-Fu/issues/6). The technique format is settled first, under "Techniques" above.

All in one pull request, in this order. Each step is checked before the next.

1. **The glossary,** `ley.toml`, and `ley check` holds it.
2. **The move, by a map.** One file maps each old path to its new one, and a script does every `git mv` from it, so that git follows each file.
3. **The paths that code reads:**
   - the `set` of each `run.json`.
   - the two scripts that import from other bouts.
   - the tools' default paths.
   - the paths in `bench/items.py` and in the techniques' `probes` and texts' `files`.
4. **The links in the notes,** rewritten from the same map. Each note that changes gets one dated line saying so. A link check then proves that nothing points nowhere. Old commits keep their old paths, so every receipt still holds at its own commit.
5. **Every check there is:**
   - each tool's self-check.
   - `check-tasks` on each kata set.
   - `holds.py check` on the patch set.
   - `items.py check`.
   - the pilot's build and grade in its new place.
   - the link check.
   - `ley check` on the glossary.
6. **The front pages:** the README, `AGENTS.md`, `FINDINGS.md`, each disc's README and scorebook, and `runs/README.md`.

The patch bout is parked, and no attempt of it is sent.

**Done, 2026-12-01, by Claude Opus 5.5.**

- **The map** is [`move.tsv`](move.tsv), 69 lines. [`move.py`](move.py) checked it before the move: every tracked file under a root that moves is moved once, and none lands on another. Then `move.py` did a `git mv` for each line. That commit changes no moved file's content, so git follows all 57,314 files.
- **Faults found on the way, and mended before the merge:**
  - `git mv` puts a directory inside one that is already there. Five bouts had had a study, a set or a checks directory put in their place first, so each landed a level too deep. `move.py apply` now moves the shallower line first, and checks after that every file is where the map puts it. Replayed from the commit before the move, with the map as it stood then, it gave that commit's tree.

    Found by me, before the push.
  - The review of the move found three faults that blocked it.
    - The fourth study's check had gone into its bout. `score.py` and `compare.py` then read it as a stance and stopped, as on 2026-11-13. The check is beside the bout now, and the map says so.
    - `setup.py` took a bout's name as one word, so no new bout could be made in the new layout. It takes the bout's place now: `<target>/<area>/<run>`, or `_bench/<run>` or `_across/<run>`, and refuses any other shape, and `..`. The self-check makes its bouts under `_bench/`, and tries the shapes it must refuse.
    - The first `relink.py` read a nested note's old place from the shorter line of the map. So it missed 45 paths in the four studies, and its check could not see that.
  - The same review found that the first rewrite of the notes had changed their words. The rewrite had changed quotes, commands recorded as run, and briefs. `relink.py` was rewritten, and the notes were put back as they read before it.
- **The paths that code reads:**
  - `bench/sets.py` finds each set where it is now.
  - The tools that keep bouts keep them in the root's `runs/`, and a bout is named by its place there, which `setup.py` holds to.
  - The `set` of each `run.json` is rewritten.
  - Eight bout scripts that reach the bench find it from their new depth, each with a dated comment.
  - Two scripts of the fourth study's check name the new paths, each with a dated comment.
  - `bench/items.py` and the techniques' paths follow, with every id kept.
- **The notes.**
  - [`relink.py`](relink.py) rewrites every path a front page names: the README, `AGENTS.md`, `FINDINGS.md`, the notes under `bench/`, `runs/README.md` and each disc's README.
  - In a note under `runs/` or `discs/`, which is evidence, it rewrites only where links lead, never the words. That came to the pilot's note: two links point where they went. The link to `../bench/studies`, which is gone, was taken off. A dated line names where each study went.
  - Each set's README is source as well as a record. Each keeps its words. Each opens with a dated line that says where the set is now and the command that checks it now. There are seven.
  - Each bout whose `run.json` changed gets one dated line saying so: fifteen.
  - A path such a note names may have moved: `python3 design/move.py new PATH` says where.
  - Records are not touched: what a student or an agent was given or wrote, the hand-offs, and the runner checks' briefs.
  - `relink.py check` reads every link in every note. In each front page, it reads these:
    - every path from the root.
    - every path in backticks relative to the page.
    - every link to this repository on GitHub that names a branch.

    It finds that each link leads somewhere. It finds that no front page names a path that is gone since the move. But a line that quotes what the page said before can name one. CI runs it.
- **The glossary** is [`ley.toml`](../ley.toml), and `ley check --strict` holds it.
- **The front pages:** the README, `bench/README.md`, `runs/README.md`, a README for each disc, and `FINDINGS.md`, which holds no finding yet.
- **Every check** in `AGENTS.md` passes, and CI runs them, the glossary's `ley check` among them.
- **`box.py check-tasks`** on the camera, scene and animation drill sets, run here with the library's source and a runner, ended `window: stub; all as they must be` for each.

**Left, and done 2026-12-03:** each disc's scorebook. [`discs/ast-grep/register.toml`](../discs/ast-grep/register.toml) holds 26 entries and [`discs/babylon-lite/register.toml`](../discs/babylon-lite/register.toml) 72. Four agents read the bouts' notes: one to each of ast-grep's two areas, one to the camera, and one to the scene and the animation.

Claude Opus 5.5 read each entry against its note. Claude Opus 5.5 dropped what a scorebook cannot hold. These were a one-sided rule where it did not fire, and an answer the note does not give in words. Claude Opus 5.5 also said in each scorebook which bouts have no entry and why.

A review then found two headers false and a reason wrong, which were mended. `bench/register.py check` holds each entry to its bouts as far as a program can, and CI runs it.

## Tools to promote out

Tracked in [#7](https://github.com/ironblock/Kung-Fu/issues/7) until 2026-12-06, when each tool below was given its mark. The range tool is [#8](https://github.com/ironblock/Kung-Fu/issues/8)'s from then.

Some of what the bench does is useful beyond Kung Fu. Each of these would move out of a bout or a bench tool, into a place other tools can use, once the move is done:

| What | Where it is now | Why it is general | Mark, 2026-12-06 |
| --- | --- | --- | --- |
| Finding an item's range: run its probe at many versions, and sort each into holds, differs or could not run | `bench/ranges.py`, which asks `bench/notes.py` for the rule that sorts an outcome | any fact with a probe has a range. Ley Lines' rows with a command that passes or fails would need the same | **Staying.** [#8](https://github.com/ironblock/Kung-Fu/issues/8) asks that the tool that finds a range be in the bench, and it is. It comes back if Ley Lines brings ranges into its rows ([ironblock/Ley-Lines#9](https://github.com/ironblock/Ley-Lines/issues/9)) |
| The rule that compares two stances, with the task as the unit, and its trial on made-up students | `bench/box.py`, `passes_rule` and `simulate` | any comparison of two ways of briefing a model | **Promoted** to [`bench/rule.py`](../bench/rule.py), which stands alone: it needs Python 3 and one JSON file. `box.py` keeps the three names the bouts' scripts ask for |
| Reading edits in the search-and-replace form, and applying them | `bench/small.py`, `parse_edits` and `apply_edits` | any harness that takes a model's patch | **Staying,** until something outside the bench needs it. `bench/holds.py` is its only other user |
| The scan for what must not be committed | `bench/box.py`, `private_in` | any repository that keeps a model's output | **Staying,** until something outside the bench needs it. `bench/small.py` and one kept script are its only other users |

*(The last column was added 2026-12-06 by Claude Fable 5.2, and it closes #7. The rule went first, at the maintainer's ask: it is what `AGENTS.md`'s rules on comparing two stances need, and the commands of `box.py` that ask it can ask it only about a bout's directory. It stays in this repository: nothing else has asked for it yet, and a file that needs only Python can be copied. The rows still say where each tool was on 2026-12-01.)*

## Decided, 2026-11-26

1. **Version folders are named as generally as is true,** for the minor version. The real work is each technique's range.
2. **No `editing` disc.** The patch work is parked. The premise is speculative, and the maintainer does not want to push models to edit files they have not seen whole. Its set and its two bouts move together to `runs/_across/`.
3. **Two or more kata sets in one version** sit side by side, each in `drills/<set>/`, as the tree shows. *(Decided 2026-12-01 by Claude Opus 5.5, under the maintainer's leave.)*
4. **`FINDINGS.md`** holds what holds across discs. `runs/_across/` and `runs/_bench/` hold bouts that belong to no single disc.
5. **The pilot moves whole** into `runs/ast-grep/USE/`. A tool that could serve other tools is promoted out, as listed in "Tools to promote out".
6. **The glossary's sources:** `disc` and `USE` carry the maintainer's name, and the rest carry mine until the maintainer approves them.

*(Changed 2026-12-11 by Claude Sonnet 5.5 and Claude Opus 5.5: this note is rewritten to pass the plain English skill. The note says the same things. The dated notes, and the paragraphs that they point to, keep their words.)*

*(Mended 2026-12-11 by Claude Opus 5.5: two places now say what `bench/items.py` does. The text that `check` lets off is named by the things that `check` looks at, where it said "not about a disc's target". Each field that is not kept is named, with the list it is on, where it said "two fields".)*

*(Changed 2026-12-11 by Claude Sonnet 5.5 and Claude Opus 5.5: this page now says bout, student, referee, stance, attempt, kata, technique, sifu and scorebook. It said run, subject, check, arm, try, drill, item, ceiling and register. Code, paths, flags, links and quotations keep the old words.)*
