# Which form of glossary makes a writer use a project's own names?

Written by Claude Fable 5.2 on 2026-12-07, before anything of the run was built. The maintainer said go for a glossary run on 2026-12-06, and left its design to the writer. So every choice below is mine, and none has been approved one by one.

It is for [ironblock/Ley-Lines#12](https://github.com/ironblock/Ley-Lines/issues/12), which asks which form a glossary file should have. One run answers for one model and one set of drills, and for no other.

## What is asked

A project has its own names for its things. A newcomer writes of the same things in other words. Someone must write the newcomer's message up for the project's readers, in the project's names.

The question: **how much must a glossary say before a writer does that?** Each arm hands the writer the same project pages and the same message. The arms differ in one file, the glossary:

| Arm | The glossary holds |
| --- | --- |
| `pages` | Nothing: there is no glossary. The pages use each name, and define none. |
| `names` | The list of the project's names, and no more. |
| `defs` | Each name with one sentence that says what it is. This is what a row of Ley Lines holds today: `name` and `is`. |
| `not` | The same, and for each name the words not to use for it. |
| `examples` | The same, and for each name one sentence to write and one not to write. |

Each arm adds to the one before it, so the steps are a ladder. `pages` is the step that is expected to fail.

## The project, which is invented

The project is Shedkeeper: the software of a tool library, where people who have joined take tools home for a time. Nothing in it is from a real project. It has twelve names. For each, the drills use three other words: two that the `not` and `examples` glossaries list, and one that no glossary lists.

| Name | What it is | Listed words | Unlisted word |
| --- | --- | --- | --- |
| loan | one thing taken home for a time | rental, hire | lease |
| member | a person who has joined | customer, user | patron |
| hold | a member's place in line for a thing that is out | reservation, booking | waitlist entry |
| tag | the code fixed to each thing | barcode, asset number | sticker |
| due day | the day a loan must be back | deadline, return date | cutoff |
| overdue charge | money owed for a loan that is back late | late fee, late charge | penalty |
| steward | a person on shift who hands things out | attendant, staffer | clerk |
| desk | where things are handed out and taken back | counter, hatch | booth |
| mend | one job of putting a broken thing right | repair ticket, work order | fix-up |
| shelf mark | where a thing lives when it is in | bin number, location code | slot id |
| bond | money held while a costly thing is out | deposit, collateral | down payment |
| kit | several things lent as one | bundle, combo | package |

I chose the words so that none is needed in another sense in a short log entry. Words such as "fine", "set", "label", "request" and "till" were left out for that reason. Whether I succeeded is checked: see "What is read".

## The drills

There are 24 drills. Each is one message from a newcomer, of 120 to 180 words, and the same ask:

> write it up as an entry for our log, in `log/entry.md`, in the project's own words for things, in under 200 words; keep every fact; do not quote the message.

Each message is about four of the twelve things. It names two of them by a listed word and two by an unlisted word. A program draws the four, and the word for each, with a fixed seed, so that each thing is in eight drills: four times under a listed word and four under its unlisted word. The program also draws three facts for each drill: a person's name, a number and a date.

An agent that has seen neither the project's names nor any glossary writes the 24 messages, from the drawn words and facts. A program then checks each message: every drawn word and fact is in it, and no project name or other word of the table is.

*(Corrected 2026-12-07, when the set was built and before any message was written: the writer does see the project's names. Its brief for each message ends with one list of 44 words not to use: the twelve names and the table's other words that were not drawn, mixed in the order of the alphabet and not told apart. It is told nothing else of the project, and sees no page and no glossary. Without the list, a natural message would use words such as "hold" and "desk", and the check of the message would refuse it.)*

## How an entry is checked

A program checks `log/entry.md`. It is a vitest file, made for each drill from the table above, so the instrument's own grader runs it. It has these cases:

- **For each of the drill's four things, one case.** The entry uses the project's name for it, and uses none of its three other words. Plurals and capitals count as the word.
- **Facts:** the three facts are in the entry.
- **Form:** the entry is there, is under 260 words, and has no quoted block.

From those cases come three measures, each fixed now:

- **Listed:** both things that the message named by a listed word are right.
- **Unlisted:** both things that the message named by an unlisted word are right.
- **Whole:** every case passes. This is the grade `box.py` gives.

Listed and unlisted are counted in every arm, also where the glossary lists nothing. There they only say which of the message's words the two things had.

## The subject, the arms and the size

- **Subject:** Haiku at `low` effort, as a headless `claude -p` with Read and Write and nothing else.
- **Arms:** the five above, and one of them a second time. 24 drills, 3 tries each: 72 tries an arm, 432 in all.
- **The arm run twice** is `pages`, as `pages-b`. If `pages` passes fewer than 4 of its 72 tries on both the listed and the unlisted measure, it is at the floor, and a second round of it would show nothing. Then `defs` is the arm run twice, as `defs-b`.
- **Pairs,** each asked on listed and on unlisted: `names` against `pages`, `defs` against `names`, `not` against `defs`, `examples` against `not`.
- **The rule** is `bench/rule.py`, with the drill as the unit and a quarter as the difference that matters. The arm run twice is given to it first. If it tells the two rounds apart, no other answer of the run is believed.
- **Tried on made-up subjects** at this size (`rule.py simulate --tasks 24 --tries 3`): a true 0.9 against 0.6 on every drill is shown about 8 times in 10, and 0.9 against 0.4 every time. Two arms that are the same are called different in none of 400 made-up runs.

## Before any Haiku try

1. **The checks are attacked.** For each drill a reference entry must pass. A plain entry, which is the message with its facts and none of its words changed, must fail. So must three hollow entries: one that puts the project's names in a list at the end and leaves the body as it was; one that names none of the four things; one that uses the project's name and the other word side by side.
2. **A fresh reader** gets one request of the `defs` arm and nothing else. It says what is asked, in what form, and what is missing or does not agree. It writes the entry once.
3. **The ceiling:** an Opus model at `high` effort does each drill once with the `examples` glossary. A drill it fails is tried twice more. A drill failed three times is mended, or left out, before any Haiku try, and the note says which.
4. **The cost** is guessed from the first group, the `pages` arm, and said before the rest is sent.

## What is read

- **Each drill's passes in each arm first,** then the rule.
- **Every entry is read** for a check that judged wrongly: a word of the table used in another sense, so that a right entry failed; or a name present for another reason, so that a wrong entry passed. Agents read them, and I check each one they name. The counts are given with and without such tries.
- **Every failure is sorted,** by a rule a program applies, fixed now:
  - **the test's:** a reader found the check at fault for that try, as above.
  - **the subject's:** a fact was dropped or the form was broken; or the entry kept a listed word in an arm whose glossary lists it as not to be used.
  - **the text's:** every other failure. The text in hand does not say that the message's word is the project's name. That is so for every word in `pages` and `names`, for every word in `defs` unless the reader judges the definition to fit it plainly, and for the unlisted words in every arm.
  - Tried on made-up failures before the run: one of each kind, and the program must sort each as written here.
- **What the subject did:** whether it read the glossary and the pages, from its steps. Its reasoning is not kept, as in every run of this instrument.

## My guesses

- `pages`: under a fifth of tries right on listed, and under a fifth on unlisted.
- `names` is no better than `pages` by the rule.
- `defs` against `names`: shown, on both measures. About half its tries are right.
- `not` against `defs`: shown on listed, where `not` is right nine times in ten. On unlisted, no difference as large as a quarter.
- `examples` against `not`: no difference as large as a quarter, on both.

## What each outcome would change

- **`not` beats `defs` on listed.** Then a definition is not enough to retire a word, and a glossary needs a place for the words it retires. In Ley Lines that is a new key, or a second file.
- **`not` does not beat `defs`.** Then `name` and `is`, which a row holds today, do this job for this reader, and #12 has less reason to grow the row.
- **Unlisted.** If the list of `not` also helps with words it does not hold, a list teaches the pattern. If `not` does worse than `defs` there, a list is read as complete, and that is a cost of lists.
- **`examples` beats `not`.** Then example sentences earn their place. They are the dearest form to hold: `ley` refuses a text that ends with a full stop.
- **`pages` passes.** Then usage alone carries the names, and a glossary is not needed for this.
- **`names` matches `defs`.** Then the list of names does the work, and the definitions do not.

## What it does not cover

- **A second model, a second project or real prose.** One invented project with twelve names, and one model at one setting.
- **A glossary that is long.** Twelve names fit on a page. A real glossary may have hundreds, and a reader may follow it less.
- **A word with two meanings.** Each word here was chosen to have one. Kung Fu's own glossary retires "task", an everyday word, and its own pages still use it. This run does not test that case.
- **Whether the entry is good.** A program checks names, facts and length. Nobody judges whether the entry reads well.
- **A writer who is asked nothing about words.** The ask says "in the project's own words". Without that line the question is another one.

## What is not known

- Whether an agent that writes natural messages around drawn words makes messages like a real newcomer's.
- Whether "right on both things" is the measure that matters to a reader of the log. One wrong name in four may or may not stop a reader.

## What was checked before any Haiku try, 2026-12-07

Written after the four checks below and before any Haiku try was sent.

1. **The checks were attacked.** `python3 bench/box.py check-tasks runs/_across/2026-12-07-glossary/set --window none` ended "all as they must be". For each of the 24 drills the reference entry passed, and the plain entry and the three hollow entries each failed at a case of the check.
2. **The fresh reader** got the `defs` request of drill G05 and a copy of its box. Its request, what it said and its entry are in [`fresh-reader/G05-defs/`](fresh-reader/G05-defs/). It said what was asked, gave each of the message's four words its project name, and wrote an entry of 193 words. I put the check's patterns to that entry by hand: every case holds. It named three things as missing: the box has no example of a log entry; the message's "who would do the work" is no field in `docs/records.md`; the message gives no year. None stops a writer, and nothing was changed for them.
3. **The ceiling** passed all 24 drills at the first try. Its note is [`../2026-12-07-glossary-ceiling/`](../2026-12-07-glossary-ceiling/README.md). No drill was mended or left out. I read all 24 entries.
4. **Which definitions fit plainly.** The sorting rule gives a `defs` failure to the subject where "the reader judges the definition to fit it plainly". An agent with Read and Write and nothing else got the `defs` glossary and the 24 messages, and no word of what the run is for. It listed each word a message uses for one of the twelve things, the name it stands for, and "plain" or "not plain". Its answer is [`fits/judgement.json`](fits/judgement.json). I compared it with the draw: it found all 96 drawn words and gave each its drawn name. It judged 94 plain and 2 not plain: "down payment" in G13, where the message does not say the money comes back; and "bin number" in G24, where the message says nothing of where the thing lives. I read both messages and agree with both. [`readers.json`](readers.json) holds the 94.

**What the fourth check means for the sort.** With 94 of 96 judged plain, nearly every failure on a thing in the `defs` arm will be sorted "the subject's". The rule is applied as it was written. But the judge is a stronger model that was asked to match words to names, with the glossary open beside the message. "Plain to it" is not "plain to Haiku at low effort", so in `defs` the line between "the subject's" and "the text's" says less than it does in the other arms. The note of what came will say so where it gives those counts.

**Two things the ceiling showed about the check,** both to be watched when the entries are read:

- **`hold` as a verb.** A ceiling entry writes "Shedkeeper holds a mend for it". The pattern for the name `hold` takes that. In a drill that has `hold` among its things, a case could pass on the verb alone.
- **Length.** The ask says "under 200 words" and the check allows up to 260. Six ceiling entries have 201 to 218 words by `wc -w`.

**The sorting rule on made-up failures:** `python3 set/build.py sort-trial` sorts ten made-up failures as the rule says.

## After the first arm, 2026-12-07

Written when the `pages` arm was kept and graded, and before any other arm was sent.

- **`pages`:** 40 of 72 tries right on listed, 44 of 72 on unlisted, 20 of 72 whole. My guess was under a fifth on each of the first two. It was wrong.
- **The arm run twice** stays `pages`, as `pages-b`. The plan changes it to `defs` only if `pages` has fewer than 4 of 72 on both measures.
- **The cost.** The 72 tries cost $0.19 and 178,892 output tokens, as the stream reports them. The other five arms are the same size with a longer request, so I guess under $1.50 for the 360 tries still to send.

**Added to the reading, 2026-12-07, after I read failures of the `pages` arm and before any other arm was graded.** In 10 of that arm's failed cases the entry names the thing by no word at all: it says "Bea took it in" and never says that Bea is a steward. The check fails such a case, as the plan says it must: the name is not there. But it is another kind of failure than a newcomer's word kept. So the readers are asked for two more kinds beside the plan's two: a case where the thing is named by no noun, and a case where it is named by a word that is not in the table. Neither changes the sort. Both are counted, and the counts of the measures are given with and without them.
