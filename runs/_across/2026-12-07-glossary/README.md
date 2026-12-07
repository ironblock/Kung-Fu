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

### The arm run twice

| Measure | `pages` against `pages-b` | The rule says |
| --- | --- | --- |
| listed | -0.06 (-0.21 to +0.08), 6 drills up and 8 down | no difference as large as a quarter |
| unlisted | -0.08 (-0.18 to +0.01), 2 up and 9 down | no difference as large as a quarter |
| whole | -0.18 (-0.31 to -0.07), 1 up and 10 down | cannot tell |

On listed and unlisted, the two measures the pairs are asked on, the rule does not tell the two rounds apart. So its answers below count.

**On `whole` the two rounds do not look alike.** One arm passed 20 of 72 and then 33 of 72, and the rule's interval does not hold zero. I compared the 72 requests of each round: they are the same, the box's path apart. `pages` was sent first, four tries at a time, and `pages-b` straight after it, five at a time: the first try of one and the last of the other are nine minutes apart. I know of no other difference. So on this run a difference under about 0.2 on `whole` between two arms says nothing, and I read no pair on `whole` except where it is far above that.

### Each pair

| Pair | Listed | Unlisted |
| --- | --- | --- |
| `names` against `pages` | +0.10 (-0.03 to +0.24): no difference as large as a quarter | +0.17 (+0.07 to +0.28): cannot tell |
| `defs` against `names` | +0.07 (-0.01 to +0.17): no difference as large as a quarter | -0.01 (-0.11 to +0.08): no difference as large as a quarter |
| `not` against `defs` | **+0.25 (+0.12 to +0.39), 11 drills up and none down: shown** | +0.14 (+0.04 to +0.24), 9 up and 1 down: no difference as large as a quarter |
| `examples` against `not` | +0.03 (+0.00 to +0.08): no difference as large as a quarter | -0.04 (-0.14 to +0.04): no difference as large as a quarter |

- **One step is shown: the list of words not to use.** With it, 70 of 72 tries are right on listed; with definitions alone, 52. The mean is 0.25 and the size that matters is 0.25, so the answer stands at the edge. See the next section for how it moves with the reading.
- **`names` against `pages` on unlisted** is "cannot tell", and the second round of `pages` stands between them: 44, 50 and 56 of 72. Two rounds of one arm differ by 6 tries and `names` is 6 above the better round. I read nothing from it.
- **On `whole`,** `not` against `defs` is +0.32 (+0.19 to +0.46), 16 drills up and 1 down. That is above the 0.18 the two rounds of `pages` differ by.

### What was read, and what the reading changed

**Who read.** Six agents, each with Read and Write and nothing else, read all 432 entries, four drills an agent. Each got a drill's message, its four things, every entry and the check's verdicts, and was asked for the plan's two kinds of wrong verdict and the two kinds added on 2026-12-07. Their answers are in [`readers-said.json`](readers-said.json): 57 cases. For every case they named as a wrong verdict I read the sentences of the entry that the case turns on, and for the three I ruled sure, more of the entry. I read five other Haiku entries whole. I did not read the rest.

**A check on the readers.** They reported 37 failed cases where the entry has neither the name nor a word of the table. A program counts the same 37, case for case.

**My rulings,** in [`readers.json`](readers.json):

- **Sure, three cases.**
  - `pages/G15/1`, `hold`: failed wrongly. The entry writes "hold" for the thing and "the next member on the waitlist" for the line. The check's pattern for "waitlist entry" takes "waitlist" alone.
  - `defs/G13/1`, `hold`: passed wrongly. The entry calls the hold "her loan", and the only "holds" in it is a verb: "check D07 holds only what Shedkeeper says it does". The ceiling had shown this could happen.
  - `defs/G24/1`, facts: failed wrongly. The entry gives the date as "2026-06-21" and the check wants "21 June". The entry made up the year.
- **Close, eight cases, all drill G09 and the name `tag`.** The message says "barcode" twice: for the code on the machine, and for "the digits under the barcode on his paper slip". Eight entries write "tag" for the first and keep "barcode" for the print on the slip. That print is a barcode in the plain sense, and a tag is "the code fixed to each thing", so the entry may be right. Or it is the newcomer's word for the same code, left as it was: the ceiling's entry and three Haiku entries wrote "the tag on his paper slip". I cannot decide it. The eight are in `pages` (2), `pages-b` (1), `names` (3) and `defs` (2).
- **Judged right, against a reader's doubt.** Five entries of G07 keep "fix-up" as the name of a button; one keeps "user 2132 on the screen"; one writes "shelf mark (the screen's 'bin number')"; one writes "combo kit". In each the newcomer's word is still there for the same thing, which is what the case is for.

**The pair that is shown, under each way of counting** (`glossary.py rule --as read`, `--as close`, `--as kept`):

| Count | `not` against `defs` on listed | The rule says |
| --- | --- | --- |
| as the check judged | +0.25 (+0.12 to +0.39) | shown |
| with the three sure rulings | +0.26 (+0.14 to +0.40) | shown |
| with those and the eight close cases given to the writer | +0.24 (+0.11 to +0.38) | cannot tell |
| with the sure rulings, and a thing also right when no word of the table is kept | +0.25 (+0.13 to +0.39) | shown |

So the direction does not turn on the reading: no interval holds zero, and no drill goes down. Whether the size reaches a quarter does turn on it. I say: the list helped on listed words, by about a quarter of tries. No other pair's answer changes under any of the four counts, except that `names` against `pages` trades "cannot tell" between listed and unlisted in the last.

### How the cases failed

Failed cases of a thing, by what the entry holds:

| | `pages` | `pages-b` | `names` | `defs` | `not` | `examples` |
| --- | --- | --- | --- | --- | --- | --- |
| the newcomer's word, and no name | 31 | 21 | 21 | 14 | 3 | 6 |
| the newcomer's word, and the name too | 27 | 25 | 18 | 20 | 2 | 6 |
| neither: the thing has no noun, or another word | 10 | 10 | 6 | 6 | 5 | 0 |

- **About half the failures are mixed.** The writer knew the name and used it, and the newcomer's word stayed in one sentence beside it.
- **Two words carry most of what is left with a list.** In `not` and `examples`, 14 of the 22 failed cases are "package" for `kit` and "booth" for `desk`, both unlisted. In G19 all six entries of the two arms keep "the fencing package" as if it were the thing's own name.
- **A newcomer's word read as a second thing.** With no glossary, some entries set the word against the name: "Gus ... made a work order for it. No mend was opened". All 12 entries of G15 in `pages`, `pages-b`, `names` and `defs` keep "work order"; the 6 in `not` and `examples` do not.
- **Things the readers saw that no case counts.** A case passes when the name is there once, also when the entry mostly calls the thing by a word outside the table ("crate" for the kit, "helper" for the steward). Some entries state what the message does not ("lent the dehumidifier to Solveig Calder", "Bram's hold"). The plan left "whether the entry is good" out, and it stays out.
- **`tag`.** The glossary says a tag is "the code fixed to each thing". In G01 five entries without a list write "sticker" for the label that peeled and "tag" for its code. The definition invites that split.

### The sort

`glossary.py sort --write` wrote each failed try's `whose.txt`, and `box.py tally --strict` passes.

| | `pages` | `pages-b` | `names` | `defs` | `not` | `examples` |
| --- | --- | --- | --- | --- | --- | --- |
| failed tries | 52 | 39 | 36 | 32 | 9 | 10 |
| the text's | 51 | 39 | 36 | 1 | 7 | 10 |
| the subject's | 0 | 0 | 0 | 30 | 2 | 0 |
| the test's | 1 | 0 | 0 | 1 | 0 | 0 |

Three things about it:

- **`defs`: 30 the subject's.** That follows from the judgement made before the tries, which found 94 of 96 definitions to fit plainly. As the note of that day says, it shows what a stronger reader finds plain. I would not say from it that Haiku could have done those 30.
- **The two "the test's"** each have a case the check judged wrongly, and each also fails a case it judged rightly. With the check mended, both would be the text's.
- **The two "the subject's" in `not`** are G01, where the entry names the steward by no noun. The plan's words give the subject a failure where "the entry kept a listed word". The program gives it any failed listed thing in an arm with a list. Here the two differ, and the program's answer is the one written.

### What the subject did

By its steps, every try read `README.md` and both pages under `docs/`. Every try of the four arms with a glossary read `GLOSSARY.md`. Its reasoning is not kept.

Three tries named a path outside their box, and two of them wrote a file there: `names/G22/2` wrote `/tmp/probe`, `not/G23/2` wrote a `probe.txt` in a scratch directory, and `not/G18/1` tried to read such a directory. The tool did not mark them spoiled, each wrote its entry in the box, and all three passed. They are counted as they were graded.

### My guesses, beside what came

| Guess | What came |
| --- | --- |
| `pages`: under a fifth of tries right on listed, and on unlisted | Wrong. 40 and 44 of 72; 44 and 50 in the second round. |
| `names` is no better than `pages` by the rule | Right on listed. On unlisted the rule says "cannot tell". |
| `defs` against `names`: shown on both, about half of `defs` right | Wrong. No difference as large as a quarter on both. 52 and 55 of 72 right. |
| `not` against `defs`: shown on listed, nine in ten right; no difference on unlisted | Right: shown, at the edge of a quarter, 70 of 72. On unlisted, no difference as large as a quarter. |
| `examples` against `not`: no difference on both | Right. |

### What it says to #12

One run, one model at one setting, one invented project of twelve names. An effect seen once is a result and not a finding.

- **A list of words not to use did what a definition did not.** With `name` and `is` alone, a writer told to use the project's words still got 22 of 144 things wrong that the message named by a listed word, and in 19 of them a word of the table was kept. With the words listed, it got 2 of 144 wrong, and in neither was the word kept: both entries name the steward by no noun. So if a glossary is to retire words, this run says it needs a place for them. It is the only step of the ladder the rule shows.
- **The measure is close to the arm.** The check fails an entry for the very words the list names. So "listed" asks whether a writer leaves out words it was told to leave out. That is the job of a glossary, but it is also the easiest form of the question.
- **A list was not read as complete.** On the words no glossary lists, the arm with the list did no worse than definitions alone: 136 against 126 of 144 things. The interval for the tries, +0.04 to +0.24, does not hold zero, and the rule says the difference is under a quarter.
- **Definitions added nothing the rule can see over the bare names.** 116 and 122 of 144 on listed; 127 and 126 on unlisted.
- **Example sentences added nothing over the list.** On listed there was no room: 70 and 72 of 72. On unlisted, 65 and 62.
- **The pages alone carried most names.** With no glossary, three things in four were named right. Three short pages that use each name are a strong text. A real project's pages may use its names less evenly.

### What is not known, after the run

- **Whether the two rounds of `pages` differ by chance.** On `whole` they are 13 tries apart.
- **Whether the readers missed a wrong pass.** A wrong pass needs a reader to see that a name is there only as a verb or for another thing. One was found in 432 entries. A scan by pattern that I tried was too loose to check them.
- **Whether a list still helps when it is long,** or when its words are everyday ones.
- **What a writer does when the ask does not say "in the project's own words".**
