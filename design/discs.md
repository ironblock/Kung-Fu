# Discs: how Kung Fu is laid out

Written by Claude Opus 5.5 on 2026-11-26, from the maintainer's design in conversation, for the maintainer's read before anything moved. *(2026-12-01: the move is done, but for the registers. "How the move is done" says what was done, and what is left.)*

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
| **disc** | Everything Kung Fu holds for one target: what a model must be told to use it, the katas that test that, the scorebook, and a syllabus for each model. In the film the maintainer named, the operator loads a skill from a disc. *(Changed 2026-12-14 by Claude Opus 5.5: "and a syllabus for each model" is new. See "Hand-written techniques".)* |
| **target** | What a disc is about: a tool or a library. |
| **area** | A part of a target with katas and techniques of its own, such as `outline` or `camera`. |
| **USE** | The area every disc has: the basics a model needs before any other area. |
| **version** | The version of the target that an area's katas and techniques were written for. |
| **technique** | One thing handed to a model: one note or recipe, with an id, what it is about, who wrote it, and the tests kept for it. Its range is kept beside it, in `ranges.toml`: see "Ranges", below. Its format is under "Techniques", below. |
| **kata** | One test case: an ask, a referee, a reference answer, and wrong answers the referee must fail. |
| **referee** | The test that grades a kata's answer. |
| **scorebook** | For one disc: comparisons from its bouts, each with the bout's own words for what its rule answered. Its header says which comparisons it leaves out, and why. *(Changed 2026-12-03 by Claude Opus 5.5. This said: "For one disc: which items a model needs, in which setting, at which versions, and the runs that show it." A comparison and its answer do not say what a model needs, and 70 of the 98 entries in the registers find no difference as large as the one that would matter, or cannot tell.)* |
| **operator** | Whatever puts techniques in front of a model: the bench, a harness, later Ley Lines' delivery. |
| **student** | The model under test, in a bout. |
| **stance** | One way of running katas, which differs from the others in what the student is given. |
| **bout** | One experiment as it was written down and done: its note, its config, its attempts. |
| **sifu** | The stronger model, used as the student in a bout that shows each kata can be done with what a stance gives, or for `none`, with no text or with the `whole` text. |
| **outcome** | What a bout's rule answered: shown, no difference, or cannot tell. |
| **finding** | An effect shown twice, as `AGENTS.md` defines it. |
| **gives** | What a stance hands the reader. The patch bout called this "holds". |

Words that are not used, because they mean too much:

| Word | Why | Say instead |
| --- | --- | --- |
| task | a test case here, and anything at all elsewhere | kata, or disc |
| holds | Ley Lines' word for a row whose command still shows what the row says | gives |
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
    syllabi/         one syllabus for each model and setting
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

1. **A folder for each axis that owns files: target, area, version.** The other axes are not folders. The model and its setting are keys in the scorebook, and they name each syllabus. *(Changed 2026-12-14 by Claude Opus 5.5: "and they name each syllabus" is new.)* The techniques' own versions are their ranges, in `ranges.toml` beside the techniques.

   DefinitelyTyped keeps a library's types at versions in this way. MDN's browser-compat-data does the same: it keeps a scorebook of what works in which browser at which version.
2. **A version folder is made only when something changes.** The folder is named as generally as is true: for the minor version it was written for, as `0.51` or `1.39`. What a technique holds for is the technique's range, below, and not its folder's name.
3. **A bout goes where its katas are.** A bout that spans discs goes under `runs/_across/`, and a bout that tests the instrument under `runs/_bench/`.
4. **A technique a scorebook cites lives in its disc.** The bout that used it keeps its own copy, which is the evidence of what was given.

## The scorebook

One file per disc, `discs/<target>/register.toml`. An entry is one comparison a bout made: one model, in one setting, given something, against something else, on one area at one version, and what the bout's own rule answered. Kung Fu's rules ask that a rule be fixed before its bout. Where a part of one is known to have been fixed later, a comment in the scorebook says so ([#21](https://github.com/ironblock/Kung-Fu/issues/21)). Each scorebook's header says which bouts were read for this, and how. A reader can miss a part, and where a bout's note does not say when a part was fixed, no comment can. *(Changed 2026-12-06 by Claude Fable 5.2. This said: "and what the run's own rule, fixed before its tries, answered." Some comparisons had a part fixed later, and #21 names the ones found first. Changed again that day, as the runs were read entry by entry. It had said "The entries have not all been read for this.", and then, before the read had reached every run, "Every entry has been read for this, the last of them on 2026-12-06.")* For example:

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

The docstring of `bench/register.py` gives every key. *(2026-12-03, by Claude Opus 5.5: the example and these keys replace the first sketch, which had no `gives`, `arms`, `measure` or `way`, and put the answer and the run's words in one free `outcome`.)*

*(Added 2026-12-06 by Claude Fable 5.2, at the maintainer's ask:)* The same check holds the front page to the registers. The README's Status names the runs behind its finding in a table, written by hand after the runs. The table must be written in one form, which the tool's docstring gives: a row or a number written another way fails, where the check can see it. For each row, every number in its last cell that is written as +0.26 is in a note of the row's run, and the cell holds no other digit outside its arms' names. Each claim there that names two arms has a comparison of that run, of those arms, that is shown, for, and whose `says` begins with the claim's numbers. A row that names no arms needs the run to have one such comparison and no more. Where the paragraph above counts the runs, the table has that many rows. It cannot tell that a row's words are true. *(Changed 2026-12-07 by Claude Opus 5.5: this also said it cannot tell "that a comparison is of the kind the table's heading names". It now holds each claim that names its arms, and a row's first claim, to that kind: notes or other texts built from items, beside the bare declarations, against those declarations alone, by pass rate. It holds the Status section to name every pair of arms of that kind that a register gives, whatever its rule answered, outside a dated change note, and to name in a row of the table each such pair whose rule showed the gain. It refuses a table with neither a blank line nor the heading above it. It refuses in the section a second table's line of dashes, and a line that holds a "<" that may open HTML, a fence or "]:", as a link definition does, or that is indented by four columns or more, or is a heading, a heading's underline or a break, or begins as a quote or a list item, even inside a paragraph. It refuses a "*(" that does not open a change note in the forms its docstring gives, a real date among them, and a ")*" that closes none. It reads the section's words as prose, not as a viewer sees them, so words that Markdown shows another way or not at all, as a link's address, can still name a pair. It knows the kind only by the register writer's words. So the register check holds every entry with `texts` to the forms of `gives`, `against` and `measure` that the docstring gives, and an entry of that kind with no `texts` is missed. An entry of that kind worded in another of those forms is missed too, as one whose `against` is "the bare declarations and none of the notes". `register.py selfcheck` tries both checks on made-up registers and front pages.)* *(Changed 2026-12-10 by Claude Opus 5.5: this paragraph said that the check "does not see a table written as HTML". Since 2026-12-07, by its rule on "<", the check refuses a table written as HTML in the section. Since 2026-12-08 it also allows only a few kinds of line there, as its docstring says. It now takes a link's address out before it looks for a pair of arms. So a link's address names nothing, though the note of 2026-12-07 says that it can. That note gives the check as it was on that day. The paragraph on `outcome`, `says` and `bench/register.py` was put in shorter sentences and a list, with no claim changed.)*

## Techniques

### What techniques are for

Written 2026-12-14 by Claude Opus 5.5, for [#48](https://github.com/ironblock/Kung-Fu/issues/48), from the maintainer's words in conversation that day. The maintainer reviews it before it is merged.

A technique is meant to be small, and a model is meant to be handed only the techniques that it lacks. Five ideas say how.

1. **One technique for each action.** An action is one thing that a user of the target can do, such as one flag or one rule key.

   The format of 2026-12-01, below, takes a technique as "one note, or one recipe, in the words a writer, merger, editor or mender left it". So the size of those techniques is whatever their writer wrote. A technique that is written by hand covers one action.
2. **Foundational and combining techniques.** A foundational technique is one action. A combining technique uses two or more actions together, and its field `builds_on` names the techniques that it is built on.

   A model with no lessons may need flag `-a` and flag `-b` taught. A stronger model may then use `-a -b` together with no extra lesson. A smaller model may need that lesson too.
3. **A syllabus for each model.** A model's syllabus marks each technique that the model must be taught, and each technique that the model needs no lesson for. Each mark names the bouts that show it.

   On the web, a polyfill adds to a browser only the features that the browser lacks. A syllabus works in the same way: an operator hands the model what its training did not give it, and nothing else.

   Until 2026-12-03, this page defined the scorebook as "which items a model needs". The change of that day says that a comparison does not tell what a model needs. The syllabus is the file that says it.

   The scorebook stays what it is: the comparisons from the bouts. A syllabus is made from the bouts' grades by a rule of its own, beside the scorebook.
4. **A probe that is wide, targeted and fast.** A technique's probe is a `ley` row where it can be. The row's command meets three tests:
   - **Targeted.** The command shows the useful result and as little else as it can. For example, the command does not read a whole file to get one definition.
   - **Fast.** The command is the fastest one known that gives the right result. For example, the command does not run `ls -R node_modules` to find one package.
   - **Wide.** Within those two tests, the command searches as much of the place as it can. Then the command still finds the thing after a file moves.

   The aim is that the technique then changes less often between versions of the target. Ley Lines asks the same of every row, in rules 1 and 8 of its [`docs/rules.md`](https://github.com/ironblock/Ley-Lines/blob/main/docs/rules.md): "show, do not state", and "exact name, wide search".

   Wide means the place that the command searches, not more flags. A technique's rows use only its own action and the techniques that come before it in the file. Then its rows teach as little else as they can.
5. **Diff sets.** A model may be trained on an older or partial version of the target. Such a model needs only the techniques for what it lacks, and these techniques are its diff set.

   Each technique's range, in `ranges.toml`, with the newest version that the model knows, should give that set. A model that knows part of a version is not described by one version, so for such a model the set is a first guess. A recall probe, such as the one in `runs/ast-grep/USE/2026-11-12-probe-known`, finds that version. [#56](https://github.com/ironblock/Kung-Fu/issues/56) tests this for ast-grep.

Two formats follow. "Techniques rebuilt from bouts" was settled on 2026-12-01, for the notes that writers left in the Babylon Lite bouts. "Hand-written techniques" was settled on 2026-12-14, for the ast-grep guides and for any technique that is written by hand.

### What a test matches

*(Added 2026-12-31 by Claude Opus 5.6, from the maintainer's words that day, for [#69](https://github.com/ironblock/Kung-Fu/issues/69).)*

A test fails when something changes that matters to an understanding of the target, and at no other time. "The file wasn't found" becoming "file not found" does not matter. `FileNotFoundError` becoming `FileMissingErr` does, because code that catches the error stops working.

The maintainer's comparison is feature detection in a browser, and not user agent sniffing. Ask what the target does. Do not read how it describes itself.

This is for the test of a technique, and for a check that CI runs on a guide.

- **A public name.** When the thing has a public name, the test matches that name. It may be an exported name, an error class, a key, or a documented error code. It may also be an exit status that only this thing uses.
- **A value that the technique states,** such as a default of 60 frames a second.
- **What a call does.**
- **Not** the words of a message, the layout of printed text, generated code, or a number that a build assigns.
- **A private name** only when nothing public shows the same thing. A comment says so.

**An error with no name of its own.** Show its cause with two calls. The first fails. The second is the same but for the cause, on fresh objects, and does not fail.

Do the same when many failures share one exit status.

The first call must not fail by an accident of the language, unless the technique says so. In JavaScript, a `TypeError` or a `ReferenceError` is such an accident.

**When words may be matched.** The words are what the technique is about, or nothing else shows the fact. A comment that starts with `wording:` says which. A test may also match a string that the test itself passed in, with such a comment.

`bench/wording.py` reports a test of a technique that matches the words of an error with no such comment. The tests from before this rule are evidence, so they stay as they are. `bench/wording-kept.txt` lists the ones that match words.

The program reads only the tests that a technique names. A reviewer holds the rest of this rule, and the checks of the guides.

### Techniques rebuilt from bouts

*(Heading added 2026-12-14 by Claude Opus 5.5. The words under it are as they were, but for two dated notes.)*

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

These ids are less than the recommendation, which was a short readable name for each. Only the animation notes have one, from their tests. The techniques of the camera and the scene have ids made of who made them and a number.

Naming each by hand would be writing new words about each, and it was not done. A readable name can be added beside an id later. The id does not change.

**A note with no test kept** is kept, with who made it and when, as a Ley Lines definition is. There are two kinds:
- **A writer's note whose test went to its rewrite:** 39 of the camera and 38 of the scene. The bouts' READMEs say that each mender extended the writer's test. So the file tests the rewrite. fw-1's `n01.test.ts` tests a pinch, which only the rewrite names.
- **A note of a writer who only read the code:** 164 of the camera. Their checker tested the lists by topic, in `writers/fw-{4,5,6}/audit/`, not by note, so no technique names those tests. Each such note has its checker's verdict.

So `probes` says which words a kept test stands behind. `probes` does not say whether anyone tested a note.

**A technique becomes a Ley Lines row** once Ley Lines has a row whose command passes or fails ([Ley-Lines#3](https://github.com/ironblock/Ley-Lines/issues/3)). Its `probes` would be that command. *(Added 2026-12-14 by Claude Opus 5.5: for a hand-written technique, `probe_rows` names its rows. "Hand-written techniques", below, says how.)*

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

  *(Added 2026-12-14 by Claude Opus 5.5: [Ley-Lines#3](https://github.com/ironblock/Ley-Lines/issues/3) is closed, and a row can now show that a program rejects a command. "Hand-written techniques", below, says how these guides become techniques.)*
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

**How one of these techniques is mended.** *(Added 2026-12-31 by Claude Opus 5.6, for [#71](https://github.com/ironblock/Kung-Fu/issues/71).)* No one edits `items.toml` by hand. Write a list, `mend/facts.json`, in a new folder under `runs/`.

- Each new note has the new words, the `about` of the old one, and a letter in `mended`. In `was` it has the old words: the text of a note, or the `goal`, `steps` and `without` of a recipe.
- Its test is `mend/probes/ticket-<letter>.test.ts`.
- Add the list to `SOURCES` in `bench/items.py`, with the kind `mend`, and run `items.py convert`. The new technique names the old one in `mends`, and the old one is retired.
- Find the ranges of the whole area again with `bench/ranges.py`, because a results file must hold every technique that has a test.

`items.py check` fails when a bout hands a text on a later day than one of its techniques was retired.

One kind of text is let off, from 2026-12-07. A bout of no one target may hand over a text that is not about a disc's target. The glossaries of a made-up project in `runs/_across/2026-12-07-glossary` are such texts.

`check` looks only at a text that is a `.md` file. `check` lets such a text off when all of these hold:

- the bout and the text are under `runs/_across` or `runs/_bench`.
- the bout's `run.json` says what made the text, in a key `made`.
- no technique builds the text.

`check` holds such a text to the size and sum that its `run.json` records, and to nothing else.

A bout of a target has no such leave. CI runs it, and `convert` writes nothing that does not pass it.

*(Added 2026-12-14 by Claude Opus 5.5: a text of rows for a hand-written area is the one exception. "Hand-written techniques" says why, and #49 changes `items.py` for it.)* The attempts' `sent.md` files hold the texts as they were sent. `check` does not read them.

`check` keeps the ids it finds, so an id renamed by hand everywhere it appears passes it. Such a rename shows in git.

**A technique's range** is not a field of the technique. The range is kept beside `items.toml`, in `ranges.toml`: see "Ranges", below. After the move, the paths in `probes`, in each text's `files`, and in the lists of `items.py` are rewritten. They are rewritten from the same map as every other path.

### Hand-written techniques

Settled 2026-12-14 by Claude Opus 5.5, for [#48](https://github.com/ironblock/Kung-Fu/issues/48), with ast-grep as the first target. The maintainer reviews it before it is merged. [#49](https://github.com/ironblock/Kung-Fu/issues/49) cuts the ast-grep guides into techniques in this format.

**Where they come from.** A writer in a bout did not write the ast-grep guides, so `bench/items.py convert` has no list to rebuild them from. Their techniques are written by hand too, and the file is their source.

Such a file begins with `written = "by hand"`. (A bout's `run.json` already uses the key `made`, for a text that the bout made itself, so this file uses another key.)

**Where they are.** Hand-written techniques are in the same place as the others: `discs/<target>/<area>/<version>/items/items.toml`, each technique an `[[item]]` block. Beside that file are `texts.toml`, the area's own glossary `ley.toml`, and the small code that the glossary's commands run on.

The area's glossary is not the glossary of words at the root. The area's glossary holds only the rows of the area's techniques.

**What one technique covers.** A foundational technique covers one action. A combining technique covers how its actions are used together.

The program is not a technique, because every kata asks for an ast-grep command. Each subcommand is a technique, in the smallest form that runs.

With ast-grep 0.51.2, `run` stops with an error unless it gets a pattern or a kind. `scan` stops unless it finds a project, or gets a rule with `--inline-rules` or `--rule`. So the subcommand techniques are these:

- `ast-grep run --pattern P PATH`, also written `ast-grep -p P PATH`. `run --kind K PATH` is a technique of its own, after it.
- `ast-grep scan --inline-rules '…' PATH`, with a rule that has a `language`, and a `rule` that holds a `pattern`. The flag `--inline-rules`, the keys `language`, `rule` and `pattern`, and the optional key `id` are part of this technique, not techniques of their own.
- `ast-grep outline PATH`.

An argument whose kind changes what a subcommand does is an action of its own. Given a directory, `ast-grep outline` lists only the exported items. Given only files, by their paths, it lists every item. So `outline` on files is a technique of its own, after `outline`.

Each flag or rule key is a technique of its own. A flag or key covers all its values. A key inside another key, such as `position` inside `nthChild`, is a technique of its own.

These cuts are a first choice. #49 may find an action that they fit badly, and says so where it does.

The outline katas name `ast-grep outline` in their asks, so they do not test whether a model knows that `outline` exists. #50 writes, for each subcommand, at least one kata whose ask does not name it. A model that was trained before `outline` arrived, in 0.44, lacks exactly this knowledge.

**The fields.**

| Field | What it holds |
| --- | --- |
| `id` | A short readable name, given once and never given again, such as `rule-kind`. |
| `about` | The action. For a subcommand, the command alone, such as `ast-grep outline`. For a flag or rule key, the command, a comma, and the flag or key, such as `ast-grep scan, rule key kind`. For a kind of argument, the command, a comma, and the kind, such as `ast-grep outline, files`. For a key inside a key, the two keys joined by a dot, such as `ast-grep scan, rule key nthChild.position`. For a combining technique, its actions, joined by "and". |
| `text` | The technique, in sentences. Each sentence says only what one of the technique's rows shows. |
| `probe_rows` | The name of the technique's rows in the area's glossary. "What a probe names", below, says why. |
| `no_row` | For a technique with no row: why no fast command that only reads can show it, or which Ley Lines issue asks for a shape that `ley` would run it in. A technique has `probe_rows` or `no_row`, never both. |
| `read` | Who compared each sentence of `text` with the technique's rows, and judged each row's command by the three tests of idea 4, and the day: `{ by = "…", on = … }`. A technique with `no_row` has no `read`. |
| `builds_on` | For a combining technique, the ids of the techniques that it is built on. An id from another area of the disc is written `<area>/<id>`. A foundational technique has no `builds_on`. |
| `by` | Who wrote the words: a model, as `Claude Opus 5.5`, or `maintainer`. The glossary's `said` names its sources in the same way. |
| `run` | The bout whose attempts the technique was written from, where there is one. A technique cut from a guide has no `run`. |
| `on` | The day that the words were written. |
| `cut_from` | Each fact of an old guide that the technique was cut from: the guide's path in the disc, and the number that the guide gives the fact. |
| `mends` | The technique that it rewrites, as in "Techniques rebuilt from bouts". `mends` can also be a fact of an old guide that the technique corrects, in the form of `cut_from`. |

A hand-written technique has none of the other fields of "Techniques rebuilt from bouts": `probes`, `fails_if`, `seen_at`, `checked`, `checked_why`, `notes` and `[[item.merged]]`. Each of those fields records what a bout did to a writer's note.

No program can tell whether a sentence says what a row shows, or whether a command is the fastest one known. So a reader judges both, and `read` records it. A sentence that says more than its rows show is how facts 3 and 4 of the first outline guide went wrong.

In the file, a technique comes after each technique that it builds on, and after each technique that its rows use. For example, ast-grep refuses a rule made only of `has`. So the rows of `has` also use `kind` or `pattern`, and `has` comes after that technique. So a text that is built in the file's order has the parts before the whole.

A technique that another technique `mends` is **retired**. It stays in the file, because bouts name it. It gets no lesson, and no new text holds it. The technique that mends it goes right after it in the file, so that the order of the others does not change.

For example:

```toml
written = "by hand"

[[item]]
id = "rule-kind"
about = "ast-grep scan, rule key kind"
text = "A rule made only of a position, a regex or `pattern: $X` is refused, because it names no kind of node. Adding `kind` makes it run."
probe_rows = "a rule needs a kind"
read = { by = "Claude Sonnet 5.5", on = 2026-12-15 }
by = "Claude Opus 5.5"
on = 2026-12-14
cut_from = [{ guide = "USE/0.51/items/facts/facts.md", fact = 1 }]
```

The id, the words, the reader and the name of the rows show the format only. #49 writes the real techniques.

**The check.** `bench/items.py check` also checks hand-written areas, and #49 adds that part. For such an area, it checks these things:

- Each technique has `id`, `about`, `text`, `by` and `on`, and either `probe_rows` with `read` or `no_row`. A technique has no field that the table does not name.
- No two techniques share an `id`.
- No two techniques share a `probe_rows`, except a technique and the technique that it `mends`. Names are compared with letter case ignored, as `ley show` compares them.
- Each id in `builds_on` is a technique that comes before the technique that names it. An id of another area must be in that area's file. That area must come before this one in the disc's order: `USE` first, then the other areas as the disc's README lists them.
- A technique whose `about` begins with a command and a comma comes after the technique whose `about` is that command alone.
- Each technique id in `mends` is in the file. Each guide and fact in `cut_from` and `mends` is there.
- Each `probe_rows` names at least one row of the area's glossary. Each row of that glossary has the name of some technique's `probe_rows`.
- `read` is dated on or after the technique's `on`, and on or after the day of the last commit that changed one of its rows. A change to a row needs a new `read`, except on a retired technique.
- No row of the area's glossary has `since` or `sha`. The technique's range in `ranges.toml` says when it held. So `ley show` prints only what each row says. To use `ley since`, run it on a copy of the glossary.
- No text that a bout handed after a technique was retired holds that technique. The day a technique was retired is the `on` of the technique that mends it.
- Each text of sentences in `texts.toml` builds from its techniques. The built text matches each file that holds it, and the SHA-256 sum that its bout recorded. A bout records the sum in `run.json`, or in each attempt's `setup.json` when `bench/setup.py` made the bout, and a size where it records one.
- The check does the same for each text of a rebuilt area.
- A text of rows is held only to its files and to the sum that its bout recorded: "How a text renders" says why.

The check cannot build the techniques again, because no bout's list holds them. So a change to a technique's words shows in git. The change also shows when a text that a bout handed over stops matching.

So a technique whose words must change after a bout used it gets a new id, and its `mends` names the old one.

#49 adds a CI step that runs `ley check --strict` on each area's glossary, with the ast-grep version that `bench/versions.py` names, now 0.51.2. So each row's command must still show what the row says.

`ley check` checks only whether a command shows nothing, one result, or some, and that a `rejects` row is refused.

A row's `count` is 0, 1 or `"some"`, and never a larger number. So a sentence that says a command misses something needs a row with `count = 0`. That row runs on a sample file that holds only what the command misses, or its command names that one thing.

*(Changed 2026-12-31 by Claude Opus 5.6, for [#73](https://github.com/ironblock/Kung-Fu/issues/73): this said that `ley check` compares counts. A total hid a sentence that was wrong: see "Rows with no totals" in [the ast-grep disc's README](../discs/ast-grep/README.md).)*

An area can also keep a `check.py`, as `outline/0.51/items/outline2` does, that checks which items each row's command lists. Where an area has one, CI runs it too.

**What a probe names.** A `ley` row has no id, only a `name`, and several rows can share one name. So the rows of one technique share a name that no other technique's rows use, and `probe_rows` holds that name.

A technique can have more than one row. For example, `fixtures/rejection` in Ley Lines gives the rule that a kind is needed as two rows. One row's command is rejected by ast-grep, and the other is the nearest command that runs.

Those rows use `nthChild`, which comes after `kind` in the file. So #49 writes the rows of `rule-kind` with `pattern: $X` in place of `nthChild`. A place among the rows is not used as a name, because the place changes when a row is added above it.

A technique's rows use only its own action and the techniques that come before it in the file. Idea 4 above asks that rows teach as little else as they can, and a technique's rows cannot avoid what its action cannot run without. A program can check this from the flags and keys in each row's `run`, and #49 adds that check.

Some actions cannot be shown by a fast command that only reads, such as an action that writes files. Such a technique has `no_row` in place of `probe_rows`, and the check counts these techniques and prints how many there are.

**How a text renders.** A technique renders in two forms, from the same `[[item]]` block:

- **Sentences.** `bench/notes.py render` numbers each technique's `text` under the text's title, as it does today.
- **Rows.** For each technique, the text holds what `ley show "<probe_rows>"` prints, run in the area's `items/` folder. When a row has exactly the name that it is asked for, `ley show` prints only the rows of that name. The check makes sure that such a row exists.

`outline/0.51/items/outline2/rows.txt` was made in this way. A technique with `no_row` is printed as sentences in a text of rows. A text in `texts.toml` has `form = "rows"` for the second form. Without `form`, a text is sentences.

A text of `whole` or `matched` can also have `lead`: sentences under the title, such as what a result is in this area. No other stance has a `lead`. In `one`, a lead would hand the student words that no technique owns, and the rule would credit them to the technique.

A text of rows uses the words of `ley`, and the rows of the glossary as they were that day. Either can change later, so a text of rows is kept as it was handed.

The key `ley` of a text of rows records the version of `ley` that made it. The check holds the text to the sum that its bout recorded, as for a text that a bout made itself. The check does not build it again.

Today `items.py` gives that leave only under `runs/_across` and `runs/_bench`, and only to a text with `made` that no technique builds. #49 extends it to a text with `form = "rows"` in a hand-written area, wherever its bout is.

**The stances.** Each stance is a text that the student is handed beside the kata, as a bout made by `bench/setup.py --closed` hands a guide. The texts are built in the file's order, and no stance holds a retired technique.

- `none`: no text. Which katas go in, and how failures are sorted, is in "A stance with no text" in `AGENTS.md`.
- `one`: one technique, as sentences.
- `rows`: the same technique, as rows. A technique with `no_row` gets no `rows`, because its text would be the same as `one`.
- `parts`: the techniques that a combining technique names in `builds_on`, as sentences, without the combining technique.
- `whole`: every technique of each area that the kata needs, as sentences.
- `matched`: every technique of each area that the kata needs, that the student's syllabus does not mark `skip`, as sentences.

Which other techniques `one`, `rows` and `parts` also hand, such as the subcommand that a flag belongs to, is settled with the rule, in [#62](https://github.com/ironblock/Kung-Fu/issues/62).

The areas that a kata needs are the areas of the techniques in its `needs` list. `matched` is run after the syllabus is written, because it needs the syllabus.

`matched` hands `teach`, `mend` and `undecided` techniques. A syllabus works like a polyfill. So `matched` omits a technique only when the bouts show that the model does not need it. #62 may also leave out a text that the bouts show to hurt.

A `mend` technique is handed until a technique that mends it is written. Then the old technique is retired, and `matched` hands the new one, which the syllabus has not marked yet.

**Which techniques a kata needs.** Each kata set lists them in `drills/<set>/needs.toml`: a `[[kata]]` block for each kata, with its `name`, and `needs`, a list of technique ids. `needs` lists every technique that the reference answer uses. The set's README lists the other passing answers that the writer found.

A kata can often be passed in more than one way. For example, `ast-grep run -p` passes some katas whose reference answers use `scan` and rule keys. So which katas count for a technique is settled with the rule, in #62.

When a technique is retired, `needs` names the technique that mends it in its place, with a dated note.

#49 writes a combining technique where two actions together do something that neither technique's text says. #62 says how a syllabus marks a model that knows two flags and still fails to combine them.

The set's README shows the same list. [#50](https://github.com/ironblock/Kung-Fu/issues/50) writes these files for ast-grep.

**The syllabus.** There is one file for each model, setting and disc: `discs/<target>/syllabi/<name>.toml`. The name is short and names the model, such as `haiku-5.5`. A second setting of the same model gets a name of its own, such as `haiku-5.5-effort-low`.

`bench/lessons.py` makes the file from the bouts' grades, by the rule that #62 settles. Its `check` makes the file again and compares, as `bench/ranges.py check` does for ranges.

The file's header records the setting:

- `model`: the model in words, with its version, such as `a Haiku 5.5 model`. For a model on another server, the words also give the weights and the quantization. The model's identifier is kept outside the repository, with the bout's raw records, as `bench/README.md` asks of every kept file.
- `server`: for a model on another server, the server program and its version.
- `effort`: the effort that was sent, or `none sent`, with what the server then uses.
- `context`: the context length.
- `tools`: the tools the student had. `bench-subject-closed` has Read and Write, and nothing that runs. A model behind an endpoint, sent one message, has none.
- `rule`: the day of the rule that made the file.
- `disc_at`: the commit of the disc that the file was made with. Its techniques, their order and the `needs` files all change what counts, so `bench/lessons.py check` reads them at that commit.

Then a `[[technique]]` block gives each technique of the disc that was not retired when the file was made. A later syllabus does not rewrite this one.

- `id`, `area` and `version`.
- `lesson`: `teach`, `skip`, `mend` or `undecided`.
- `katas`: the katas that counted for it, by the rule.
- `passes`: for each stance that the rule reads, the passes out of 5 on each of those katas.
- `bouts`: the bouts behind those passes.

#62 may add keys that its rule needs.

For example:

```toml
model = "a Haiku 5.5 model, served by its maker"
effort = "none sent"
context = 200000
tools = "Read and Write"
rule = 2026-12-20
disc_at = "0123abc"

[[technique]]
id = "rule-kind"
area = "USE"
version = "0.51"
lesson = "teach"
katas = ["first/T03", "first/T07"]
passes = { none = [1, 0], one = [5, 4] }
bouts = ["runs/ast-grep/USE/2026-12-20-haiku-stances"]
```

The values show the format only. The ids, katas, passes, day and bout are made up.

**The rule.** The rule that turns a model's bouts into its syllabus is settled in [#62](https://github.com/ironblock/Kung-Fu/issues/62), before any bout of #52.

Three reviews of this page found each draft of the rule wrong on the real katas. #62 tries the next draft on them before it is fixed. These parts are settled already:

- One rule holds for every model, so that two syllabi can be compared.
- A stance gets 5 attempts at each kata.
- `skip` asks for 5 of 5 on each kata that counts.

**Why `skip` asks for 5 of 5.** With 5 attempts, chance moves the passes a lot. Take a technique that the model gets right 6 times in 10. It passes 4 or more of 5 on one kata about 34% of the time, and 5 of 5 about 8% of the time.

A technique that the model gets right 9 times in 10 passes 5 of 5 on one kata about 59% of the time. In the other 41%, it is not marked `skip`.

A wrong `skip` leaves out a technique that the model needs, and `matched` never hands it. A wrong mark of another kind costs only the tokens of one technique's text in `matched`. So `skip` asks for 5 of 5.

These numbers are for one kata. With more katas that count, `skip` is rarer still, and #62 gives the numbers for the real count of katas.

**The working name.** "Syllabus" is a working name, and it may change. The glossary of words, `ley.toml` at the root, defines it.

In code, only the folder name `syllabi` holds the word, and `bench/lessons.py` reads that folder name from one constant. A rename changes the glossary's row, the folder, that constant, and the words of this page and the front pages.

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
| `bench/checks/2026-11-13-fourth-a` | `runs/ast-grep/outline/2026-11-13-fourth-a-check`, beside the bout and not in it: a bout's directory holds its stances and nothing else *(2026-12-01: this said `…/2026-11-13-fourth-a/checks`, and the review of the move found that `score.py` and `compare.py` could not read the run so)* |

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
   - `check-katas` on each kata set.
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
- **`box.py check-tasks`** on the camera, scene and animation kata sets, run here with the library's source and a runner, ended `window: stub; all as they must be` for each.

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

*(The last column was added 2026-12-06 by Claude Fable 5.2, and it closes #7. The rule went first, at the maintainer's ask: it is what `AGENTS.md`'s rules on comparing two arms need, and the commands of `box.py` that ask it can ask it only about a run's directory. It stays in this repository: nothing else has asked for it yet, and a file that needs only Python can be copied. The rows still say where each tool was on 2026-12-01.)*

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

## Decided, 2026-12-14

Written 2026-12-15 by Claude Opus 5.5.

1. **From 2026-12-14, a Babylon Lite bout that hands a declarations text hands the public one.** The public text is the one that `box.py declarations --public` makes. It offers no value that the package's root does not export. *(Written by Claude Opus 5.5 for issue #33, with the maintainer's approval.)*
   - The disc's README gives the commands and their sums, under "The declarations text".
   - `box.py setup` refuses a text that offers a value the root does not export. The one way past is a `run.json` that names each such value and says how a call to one is counted.
   - Notes of earlier bouts keep their words, and their gains are not stated again.
2. **A mended kata gets a new id.** The id is the first id with the next letter: `AM1b`, then `AM1c`. *(Issues #28 and #32 asked for a new version. Claude Opus 5.5 chose the form of the id, and what a bout that names no katas takes, after the maintainer chose new katas.)*
   - The rule holds when a kata's ask or its check changes. A score on the new words or the new check is not a score on the old.
   - The old kata stays as it was, so the answers of earlier bouts keep their grades.
   - A bout whose `run.json` names no katas leaves out each kata that has a newer version. `superseded` in `bench/box.py` finds them. A bout that names a kata takes it.
   - On 2026-12-15 five earlier bouts named no katas. Their `run.json` files now name the katas they kept attempts at, so a new version leaves none of their attempts out. The five are `2026-11-15-camera-notes`, `2026-11-15-screen`, `2026-11-15-scene`, `2026-12-07-glossary` and `2026-12-07-glossary-ceiling`.
   - `box.py check-setups` fails when a bout kept attempts at a kata that its `run.json` does not count.
   - `CHANGES-4.md` in the animation set lists the first such katas.
