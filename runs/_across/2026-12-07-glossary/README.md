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

*(Corrected 2026-12-07, after the run and its review. Two things above are not so. The pages do define most names in passing: `README.md` says "A person who joins becomes a member" and "When a member takes something home, Shedkeeper opens a loan". So the `names` and `defs` glossaries add little that the pages lack. And the arms differ in one thing more than a file: the request of each arm with a glossary has one more line, which says where the glossary is and to read it.)*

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

**Added to the reading, 2026-12-07, after I read failures of the `pages` arm and before any other arm was graded.** In 10 of that arm's failed cases the entry names the thing by no word at all: it says that Bea "took the trimmer in anyway" and never says that Bea is a steward. *(The quotation was corrected on 2026-12-07: I had written words no entry holds.)* The check fails such a case, as the plan says it must: the name is not there. But it is another kind of failure than a newcomer's word kept. So the readers are asked for two more kinds beside the plan's two: a case where the thing is named by no noun, and a case where it is named by a word that is not in the table. Neither changes the sort. Both are counted, and the counts of the measures are given with and without them.

## What came, 2026-12-07

All 432 tries were kept and graded. None was spoiled, none was sent twice, and none failed the form. The six arms cost $1.22 together, as the stream reports it; my guess for the last five was under $1.50, and they cost $1.03.

### The counts, as the check judged

Tries right, of 72 in each arm:

| Measure | `pages` | `pages-b` | `names` | `defs` | `not` | `examples` |
| --- | --- | --- | --- | --- | --- | --- |
| listed | 40 | 44 | 47 | 52 | 70 | 72 |
| unlisted | 44 | 50 | 56 | 55 | 65 | 62 |
| whole | 20 | 33 | 36 | 40 | 63 | 62 |

Things right, of 144 of each kind in each arm:

| Kind | `pages` | `pages-b` | `names` | `defs` | `not` | `examples` |
| --- | --- | --- | --- | --- | --- | --- |
| named by a listed word | 108 | 111 | 116 | 122 | 142 | 144 |
| named by an unlisted word | 112 | 121 | 127 | 126 | 136 | 132 |

`python3 glossary.py counts` prints both, and each drill and each name.

*(From here to the end, this section was written again on 2026-12-07, after an adversarial review. The reviewer was an agent that had the run's files and the note, and not my reasons. I checked each number it gave before I used it. The first version is in the repository's history, in commit `75841544e`. "What the review changed", at the end, lists what moved.)*

### The arm run twice

| Measure | `pages` against `pages-b` | The rule says |
| --- | --- | --- |
| listed | -0.06 (-0.21 to +0.08), 6 drills up and 8 down | no difference as large as a quarter |
| unlisted | -0.08 (-0.18 to +0.01), 2 up and 9 down | no difference as large as a quarter |
| whole | -0.18 (-0.31 to -0.07), 1 up and 10 down | cannot tell |

The rule says "shown" on none of the three, so by the plan's words its other answers count. But that test is weak, and the two rounds are not alike:

- **The rule can say "shown" only at a mean of a quarter or more.** Two rounds of one arm would have to differ by 18 tries of 72 to fail it.
- **On `whole` one arm passed 20 of 72 and then 33,** and the interval does not hold zero. `AGENTS.md` says of such a case that the rule's interval is too narrow to set one round beside another. So I do not argue from "the interval does not hold zero" anywhere below.
- **The 72 requests of each round are the same,** the box's path apart. `pages` was sent first, four tries at a time. The other five arms followed at once, five at a time, in the order of the ladder: `pages-b`, `names`, `defs`, `not`, `examples`, all inside 25 minutes. So the time a try was sent goes with its step, and I cannot take the two apart.

How far two rounds of one arm lie apart is the yardstick for every pair below: 4 tries on listed, 6 on unlisted, 13 on `whole`.

### Each pair, as the check judged

| Pair | Listed | Unlisted |
| --- | --- | --- |
| `names` against `pages` | +0.10 (-0.03 to +0.24): no difference as large as a quarter | +0.17 (+0.07 to +0.28): cannot tell |
| `defs` against `names` | +0.07 (-0.01 to +0.17): no difference as large as a quarter | -0.01 (-0.11 to +0.08): no difference as large as a quarter |
| `not` against `defs` | +0.25 (+0.12 to +0.39), 11 drills up and none down: shown | +0.14 (+0.04 to +0.24), 9 up and 1 down: no difference as large as a quarter |
| `examples` against `not` | +0.03 (+0.00 to +0.08): no difference as large as a quarter | -0.04 (-0.14 to +0.04): no difference as large as a quarter |

The rule says "shown" once: the list of words not to use, against definitions alone, on listed. 70 of 72 tries against 52. **I do not rest a claim on that answer,** for three reasons.

- **It stands exactly on the line.** The mean is 18 tries of 72, which is 0.25, and the rule asks for 0.25 or more. One try fewer and it says "cannot tell".
- **Half of it is three drills.** The 18 tries come from 11 drills. G15, G21 and G24 go from 0 of 3 to 3 of 3. G09 goes from 1 to 3, and seven drills from 2 to 3. Without any one of the first three the rule says "cannot tell": +0.22 (+0.10 to +0.35). Without all three it says "no difference as large as a quarter": +0.14 (+0.06 to +0.22).
- **Each of the three has a message that gives a writer a reason to keep the word.** In G15 the message says a "work order" did not stop a hold from being served, and the pages say an open mend does. An entry of `defs` writes "A work order is not a mend, so it did not stop the blower going out." An entry of `not` writes "The mend did not stop Shedkeeper from offering the blower", which goes against the project's own rule, and the check passes it. In G24 the judge before the run found "bin number" not plain. In G21 "the drain bundle, the rods, the two heads and the little inspection camera" reads as a list of four things.

### What the `listed` measure counts, and two plainer counts

A case fails when a word of the table is anywhere in the entry, also where the project's name is there beside it. Only `not` and `examples` are told so: their glossary says "Do not say". The ask says "in the project's own words" and "do not quote the message". It does not say that the newcomer's word may not be there. So the measure asks two things at once, and they come apart:

| Of 144 things in each arm | `pages` | `pages-b` | `names` | `defs` | `not` | `examples` |
| --- | --- | --- | --- | --- | --- | --- |
| listed word: the message's word is still in the entry | 30 | 26 | 24 | 19 | 0 | 0 |
| unlisted word: the message's word is still in the entry | 27 | 20 | 15 | 15 | 5 | 12 |
| listed word: the project's name is in the entry | 125 | 125 | 128 | 132 | 142 | 144 |
| unlisted word: the project's name is in the entry | 122 | 132 | 133 | 136 | 138 | 138 |

- **The list took the listed words out.** 19 kept with definitions alone, none with the list, in either arm that has it. Two rounds of one arm differ by 4.
- **Whether the list made a writer use the project's name is not shown.** By tries with both names there, `not` against `defs` is 70 against 61 on listed: +0.12 (+0.04 to +0.24), "no difference as large as a quarter". On unlisted, 66 against 64. And on this count two rounds of `pages` differ by as much: 51 and 60 on unlisted.

### What was read

**Who read.** Six agents, each with Read and Write and nothing else, read all 432 entries, four drills an agent, at the same time. Each took between one and two and a half minutes, as the harness reports it. Each got a drill's message, its four things, every entry and the check's verdicts. Their brief and the program that made their files are in [`readers/`](readers/). Their answers, put together and not changed, are in [`readers-said.json`](readers-said.json): 57 cases. For every case they named as a wrong verdict I read the sentences of the entry that the case turns on, and for the three I ruled sure, more of the entry. I read five other Haiku entries whole. The reviewer read 42 whole. Nobody but the six read the rest.

**Checks on the readers.**

- They reported 37 failed cases where the entry has neither the name nor a word of the table. A program counts the same 37, case for case. That checks only a kind a program can count.
- They were not even. Six entries of G07 keep "fix-up button", and they named five. Two keep "user 2132 on the screen", and they named one.
- The reviewer scanned every passed case by pattern for a name that is there only as a verb or in another sense, and found none beyond what the readers named.

**My rulings,** in [`readers.json`](readers.json):

- **Sure, three cases.** The reviewer would call the first and third close, and I give its reasons.
  - `pages/G15/1`, `hold`: failed wrongly. The entry writes "hold" for the thing and "the next member on the waitlist" for the line. The check's pattern for "waitlist entry" takes "waitlist" alone. Against that: "waitlist" is still the newcomer's word, as "combo" is in "combo kit".
  - `defs/G13/1`, `hold`: passed wrongly. The entry calls the hold "her loan", and the only "holds" in it is a verb: "check D07 holds only what Shedkeeper says it does". The reviewer agrees.
  - `defs/G24/1`, facts: failed wrongly. The entry gives the date as "2026-06-21" and the check wants "21 June". Against that: the entry made up the year.
- **Close, eight cases, all drill G09 and the name `tag`.** The message says "barcode" twice: for the code on the machine, and for "the digits under the barcode on his paper slip". Eight entries write "tag" for the first and keep "barcode" for the print on the slip. That print is a barcode in the plain sense, and a tag is "the code fixed to each thing", so the entry may be right. Or it is the newcomer's word for the same code, left as it was: the ceiling's entry and three Haiku entries wrote "the tag on his paper slip". I cannot decide it. The eight are in `pages` (2), `pages-b` (1), `names` (3) and `defs` (2).
- **Passes a reader doubted, which I let stand.** `examples/G03/1` uses "loans" once, for lending in general, and calls the loan itself "Stellan's record". `examples/G24/2` calls the two people "person" and "borrower" and has "members" once, in general. In both the name is there in the project's sense.
- **Fails a reader doubted, which I let stand.** Entries of G07 that keep "fix-up" as the name of a button, or "user 2132 on the screen"; one that writes "shelf mark (the screen's 'bin number')"; one that writes "combo kit". In each the newcomer's word is still there for the same thing. But see the next section: in these the message says the word is on the project's own screen.

**The check's verdict on the pair it shows, under each way of counting** (`glossary.py rule --as read`, `--as close`, `--as kept`; the last of these was added after the entries were read):

| Count | `not` against `defs` on listed | The rule says |
| --- | --- | --- |
| as the check judged | +0.25 (+0.12 to +0.39) | shown |
| with the three sure rulings | +0.26 (+0.14 to +0.40) | shown |
| with those and the eight close cases given to the writer | +0.24 (+0.11 to +0.38) | cannot tell |
| with the sure rulings, and a thing also right when no word of the table is kept | +0.25 (+0.13 to +0.39) | shown |

### Faults in the set that bear on the measures

The review found these, and I checked each in the files.

- **Messages that put the newcomer's word on the project's own screen.** "The screen asked for a bin number" (G02), "user 2132 on the screen" and "the fix-up button" (G07), "The screen gave its slot id as C14" (G06). A writer told to keep every fact can fairly keep a label of the screen. The project's own software would not use a word its glossary retires, so these messages go against the set's own premise.
- **A kit's word used as the thing's own name:** "the fencing package", "the drain bundle", "the bicycle bundle". All six entries of G19 in `not` and `examples` keep "the fencing package".
- **16 of the 24 messages are over 180 words,** from 182 to 194. The plan said 120 to 180, and the program that checks them allows 200.
- **The judge listed 101 words, not 96.** The 96 drawn words are among them, as the note of that day says. The other five are words I did not draw: "walk-in", "visitor", "borrowing", "place" and "place in a line". It judged two of them not plain.
- **The ceiling was run with the `examples` glossary only.** It does not answer for the smaller glossaries. Only its own note said so.

### How the cases failed

Failed cases of a thing, by what the entry holds:

| | `pages` | `pages-b` | `names` | `defs` | `not` | `examples` |
| --- | --- | --- | --- | --- | --- | --- |
| a word of the table, and no name | 31 | 21 | 21 | 14 | 3 | 6 |
| a word of the table, and the name too | 27 | 25 | 18 | 20 | 2 | 6 |
| neither: the thing has no noun, or another word | 10 | 10 | 6 | 6 | 5 | 0 |

- **98 of the 231 failed cases are mixed:** the name is in the entry, and a word of the table is too. Some of them set the word against the name on purpose, as in G15.
- **Two words carry most of what is left with a list.** In `not` and `examples`, 13 of the 22 failed cases keep "package" for `kit` or "booth" for `desk`, both unlisted. For `kit` the list changed nothing on the word it did not hold: 8 of 12 right under "package" in `defs`, in `not` and in `examples`, and 8, 12 and 12 of 12 under a listed word.
- **A newcomer's word read as a second thing.** With no list, some entries set the word against the name: "made a work order for it. No mend was opened". All 12 entries of G15 in `pages`, `pages-b`, `names` and `defs` keep "work order"; the 6 in `not` and `examples` do not.
- **Things the readers saw that no case counts.** A case passes when the name is there once, also when the entry mostly calls the thing by a word outside the table ("crate" for the kit, "helper" for the steward). Some entries state what the message does not ("lent the dehumidifier to Solveig Calder", "Bram's hold"). The plan left "whether the entry is good" out, and it stays out.
- **`tag`.** The glossary says a tag is "the code fixed to each thing". In G01 five entries without a list write "sticker" for the label that peeled and "tag" for its code. The definition invites that split.
- **Length.** The ask says "under 200 words" and the check allows 260. By the check's counter, 46 of the 432 entries have more than 200. None has 260.

### The sort

`glossary.py sort --write` wrote each failed try's `whose.txt`, and `box.py tally --strict` passes.

| | `pages` | `pages-b` | `names` | `defs` | `not` | `examples` |
| --- | --- | --- | --- | --- | --- | --- |
| failed tries | 52 | 39 | 36 | 32 | 9 | 10 |
| the text's | 51 | 39 | 36 | 1 | 7 | 10 |
| the subject's | 0 | 0 | 0 | 30 | 2 | 0 |
| the test's | 1 | 0 | 0 | 1 | 0 | 0 |

- **`defs`: 30 the subject's.** That follows from the judgement made before the tries, which found 94 of 96 definitions to fit plainly. It shows what a stronger reader finds plain. I would not say from it that Haiku could have done those 30.
- **The two "the test's"** each have a case I ruled the check got wrong, and each also fails a case it judged rightly. With the check mended, both would be the text's.
- **The two "the subject's" in `not`** are G01, where the entry names the steward by no noun. The plan's words give the subject a failure where "the entry kept a listed word". The program gives it any failed listed thing in an arm with a list. Here the two differ, and the program's answer is the one written.
- **The sort does not know of the faults in the set.** A try that failed only because it kept a label the message put on the screen is sorted as any other.

### What the subject did, and what it was given

By its steps, every try read `README.md` and both pages under `docs/`. Every try of the four arms with a glossary read `GLOSSARY.md` before it wrote. Its reasoning is not kept.

- **It was given more than the kept request.** 63 entries hold "2026" or "7 December", and no message gives either: the harness tells its subject the day. It also names a scratch directory.
- **Three tries named a path outside their box,** and two of them wrote a file there: `names/G22/2` wrote `/tmp/probe`, `not/G23/2` wrote a `probe.txt` in that scratch directory, and `not/G18/1` tried to read it. The tool did not mark them spoiled, each wrote its entry in the box, and all three passed. They are counted as they were graded.
- **Subjects called tools they did not have,** Bash in the main, 8 to 11 times in an arm. Each call was refused.

### My guesses, beside what came

| Guess | What came |
| --- | --- |
| `pages`: under a fifth of tries right on listed, and on unlisted | Wrong. 40 and 44 of 72; 44 and 50 in the second round. |
| `names` is no better than `pages` by the rule | Right on listed. On unlisted the rule says "cannot tell". |
| `defs` against `names`: shown on both, about half of `defs` right | Wrong. No difference as large as a quarter on both. 52 and 55 of 72 right. |
| `not` against `defs`: shown on listed, nine in ten right; no difference on unlisted | The rule's words match the guess: shown, 70 of 72; no difference as large as a quarter on unlisted. I do not rest on the "shown", as said above. |
| `examples` against `not`: no difference on both | The rule says no difference as large as a quarter on both. On listed there was no room to differ. |

### What it says to #12

One run, one model at one setting, one invented project of twelve names, with the faults named above. An effect seen once is a result and not a finding. I say less than the first version of this section did.

- **What the run shows: told which words not to say, the writer did not say them.** With definitions alone the newcomer's word stayed for 19 of 144 things. With the list, for none, in both arms that have it. That is far outside what two rounds of one arm differ by.
- **What it does not show: that a glossary needs a place for retired words.** The `not` arm adds two things at once: an order to drop words, and a table of which name each word stands for. No arm has one without the other. One line that says "do not carry the newcomer's words over" might do the same, and so might a list of "also called" with no order. And the pages already define the names, so "a definition is not enough" was not tested on a writer who had only the definition.
- **Whether the list made a writer use the name more is not shown.** 142 against 132 of 144, a difference the size of the one between two rounds of one arm.
- **On words the list does not hold, the arm with the list was no worse in sum:** 136 against 126 of 144 by the check. For `kit` and `desk` the list mended the listed words and left the unlisted ones as they were. The plan's two readings, "a list teaches the pattern" and "a list is read as complete", cannot be told apart by this.
- **Definitions over bare names: the run could not see a step,** and it was not built to. The pages define the names in passing, so the `defs` glossary adds almost nothing to them.
- **Example sentences over the list:** no room on listed, 70 and 72 of 72. On unlisted, 65 and 62.
- **The pages alone carried most names.** With no glossary, three things in four passed the check.

**What a run would need, to answer what this one did not.** Pages that use the names and do not define them. Messages in which the project's own screen never shows a newcomer's word. A check that counts "the name is there" and "the word is gone" apart. An arm with an order and no list, and an arm with a list of other words and no order. Arms sent mixed in time, and not one after another.

### What is not known, after the run

- **Why the two rounds of `pages` differ.** On `whole` they are 13 tries apart. The reviewer's trial on made-up tries gives a gap that large about 6 times in 1,000 by chance; I did not run it again.
- **Whether a wrong pass was missed.** Six readers and one reviewer's scan found one.
- **Whether a list still helps when it is long,** or when its words are everyday ones.
- **What a writer does when the ask does not say "in the project's own words".**

### What the review changed

- **The headline.** The first version said one step was shown and that a list "did what a definition did not". This one says what was counted: the listed words went out. It names the three drills, the line the mean stands on, and what the measure tells only two arms.
- **The arm run twice.** The first version read the rule's answers on two measures and set `whole` aside. The plan named no measure. This one says how weak that test is, and takes back every argument from an interval that does not hold zero.
- **"A list was not read as complete"** is taken back.
- **"Definitions added nothing"** now says the run could not have seen it.
- **Added:** the faults in the set; the counts of names there and words kept; what the readers missed; what the subject was given beyond the request; the count of long entries; that the arms were sent in the order of the ladder.
- **Small corrections:** 13 of 22 and not 15; 98 of 231 and not "about half"; a quotation no entry holds.
- **Not done, and the plan or `AGENTS.md` asked for it:** each drill's passes are not in this note, only in what `glossary.py counts` prints. After the first arm I did not look at each drill for room: on listed, `defs` had room on only 12 of the 24 drills.
