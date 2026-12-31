# For agents working in this repository

## Read in first

`README.md` says what Kung Fu is for and how a result will be judged. `runs/ast-grep/USE/2026-11-10-pilot/README.md` is the guide to the one pilot. It says what the pilot showed, what it does not show, and each claim it has had to take back. `bench/README.md` is the guide to the instrument: how one bout goes, and what each number is.

This file holds the rules for measuring. The steps under "Before you explain a score" are here for two reasons. The first pilot was explained without them. And its guide has had to take back a list of claims.

The other rules come from the brief this project began with.

A rule that lives in someone's memory fails at the moment they feel sure. So the rules live here, and where a program can hold a rule, the program holds it.

## Before you explain a score

A score says how many answers passed. A score does not say why the others failed. A student that held a wrong belief, and a student that was asked a question it could not answer, get the same score.

A cost is the same. A student spends a lot on a hard question. It spends as much on a question that has no right answer. The two numbers look alike.

So do these steps in order. Write no reason for any number until the last step is done.

1. **Keep what was sent and what came back.**
   - For each pass, keep the request as the student received it, everything the student wrote back, and what the record says it spent.
   - They go in the pass's own directory.
   - Copy a student's files after it has finished, never while it works.
   - `runs/ast-grep/USE/2026-11-10-pilot/grade.py` does not grade a pass that has no request beside it, and `bench/keep.py` keeps nothing until the record shows the student has finished.
2. **Read the request as the student did.** Read it with nothing else in front of you. Write down what it asks for, in what form, and what is missing from it.
3. **Read every answer.** Read the ones that passed too. An answer can pass for a reason that has nothing to do with the task.
4. **Read every line the tool said.** Run each answer that did not pass, and read its output to the last line. Two different faults can share a first line. `runs/ast-grep/USE/2026-11-10-pilot/grade.py` prints every line for this reason.
5. **Ask whether the student could have passed.**
   - Is everything a right answer needs in the request?
   - Can a right answer be written from the request alone?
   - Show it: write one, or run a stronger student with exactly what the stance's student was given.
   - A bout with a sifu that saw more than the stance saw does not answer this.
   - For the `none` stance the question is a different one. Does the grader accept a right answer, and can the kata be done with the text? See "A stance with no text" under "Before a bout".
6. **Sort each failure.**
   - A failure is the student's when the student had what it needed and got it wrong.
     For the `none` stance, the student's has a narrower meaning. See "A stance with no text" under "Before a bout".
   - A failure is the test's when the request, the code or the grader made it.
   - A failure is not known when you cannot tell.
   - A reply cut off by its length limit is too long. The reply is a failure of its own kind, and the score counts it as a failure.
   - The line of a cut-off reply says whether it was in a loop, and what it had written. A loop means that it said one thing, or near copies of it, over and over until it was cut.
   - Report each count beside the score. Never report the score alone.
   - In the bench, write the line in `whose.txt`: `bench/score.py --strict` fails while a failure is not sorted. For a bout set up by `bench/box.py`, `box.py tally --strict` does, and it also stops when an attempt cut off is sorted any other way. In `whose.txt`, a failure of the student is still written `the subject's`.
7. **Check each sentence against each answer it speaks for.** "All three wrote the same rule" is three claims. Quote what the student wrote and what the tool said. Put it in your own words only after the quote.
8. **Say what you did not read.** If a student's reasoning was not kept, say so, and explain nothing from its cost.

## Before a bout

- **Write down what the bout is for.**
  - Say what you expect, what each outcome would change, and how large a difference would matter.
  - Do this before the bout.
  - The maintainer says go.
  - After that, every change is written down with its date.
- **The sifu comes first.** A sifu, the stronger student, passes every task as it is worded, with exactly what the stance's student will be given. Run it again when the tasks, the code or the request change. A sifu bout from an earlier version was not measured.
  - For the `none` stance, which katas go in is decided by the next rule. The rest of this rule still holds.
- **A stance with no text.** The `none` stance measures what a student already knows of the tool. A right answer may need facts that no request holds. So a sifu may pass with no text only because it already knows the tool, or fail because it does not.
  - In the study of #51, the sifu did not know `ast-grep outline`. "The sifu comes first", applied to `none`, then set aside all 15 katas of that subcommand.
  - **Which katas go in.** For `none`, the sifu runs each kata twice: with no text, and with the `whole` text. A kata goes into the bout when the sifu passes it either way.
  - A pass with the `whole` text shows that the grader accepts a right answer, and that the kata can be done with the text. Such a pass does not show that the ask alone says what is wanted, or that the text alone is enough.
  - Until a set has its `needs.toml` (#50), the guide of the kata's area stands in for the `whole` text. For `outline`, that guide is `discs/ast-grep/outline/0.51/items/outline2/facts.md`. A fact found only in another area's guide is sorted not known.
    *(Added 2026-12-15 by Claude Opus 5.5, for #50: each ast-grep set has its `needs.toml` now. No program builds the `whole` text from it yet, so until one does, the guide still stands in.)*
  - **How a failure is sorted.** A reply cut off by its length limit is sorted as step 6 says. Any other failure is sorted in this order:
    1. The test's, when the request, the code or the grader alone made the failure, as step 6 says. When the answer also has a fault of its own, the failure is not known.
    2. The student's, when all three of these hold:
       - The sifu passed the kata with the `whole` text.
       - Every fault that made the answer fail is a fact that one sentence of the `whole` text states. Each fact is about the tool, not about what the ask means. `whose.txt` quotes that sentence word for word, beside the line of the answer that breaks it.
       - This variant's request needs nothing that the variant of the sifu's pass with the `whole` text did not.
    3. Not known, in every other case. That includes a fact that no one sentence of the text states, and a fact stated only in a text's `lead`.
  - So in `none`, the student's means the student lacked a fact that the text states. For this stance only, that replaces step 6's "had what it needed". So the counts of `none` cannot be set beside the counts of other stances.
  - Before the first bout under this rule, try it on one made-up failure of each sort.
  - How a syllabus reads these sorts is settled in #62.
  - **The study of #51** ran before this rule. Its sorts and its bout of set-aside katas stay as they are, as data.
  - #52 runs `none` again on every kata that goes in under this rule, the 6 that #51 already ran included. #54 follows this rule from the start, with the sifu's two runs. Where the bodies of #52 and #54 say otherwise, this rule wins.
  - *(Added 2026-12-15 by Claude Opus 5.5, at the maintainer's request, after the study of #51.)*
- **Have a fresh reader read one request.**
  - Give it the request and nothing else.
  - It says what it is asked, in what form, and what is missing or does not agree. It also does the task once.
  - The person who wrote the tasks knows what they meant.
  - The student knows only what it received.
- **List what the test takes for granted.** The tools the student has, the form of an answer, what each word in a task refers to. Each one points at words in a kept request. One that points at nothing is a fault in the test.
- **Turn each belief about the test into a check that runs.** `runs/ast-grep/USE/2026-11-10-pilot/build.py` stops unless every reference answer matches exactly the marked lines.
- **Hand the student what the task needs, and nothing more.** In the first study each student was handed 52 tools. And more than half of the weaker students called one that had nothing to do with the task. Name the kind of student with `bench/setup.py --student`: `bench/keep.py` then keeps no attempt from another kind.
- **Fix the size before the bout, and try the rule on made-up students.**
  - Say how many attempts, and do not add attempts until an answer comes.
  - Before the bout, ask the rule for its answer on students whose pass rates you choose.
  - If it cannot tell a difference you care about from none, the bout is too small.
  - `runs/ast-grep/USE/2026-11-12-second-a/STUDY.md` has such a table.
- **Run the stance with no guide first, and look at each task.**
  - A task that stance nearly always passes can show nothing for a guide.
  - Size the study on the tasks that are left.
  - In the second study the stance with none passed two of the six tasks nearly every time. That fact was learned from 360 attempts, and one round of that stance is 40.
- **Fix a rule for each thing the tasks test, not only for their sum.** In the second study one stance was far ahead on one task and behind on another. And one rule over six tasks gave one answer for both.
- **Give a ladder a step that can fail.** If every text passes, the study has not found where passing stops, and it says nothing about how little text is enough. Cut the lowest steps from the tool by a command, so that they have no author.
- **Do not run again what one round has settled.** A stance that passes no attempt, each for a reason that cannot change, is at the floor. Write that rule before the round, and spend the attempts elsewhere.
- **Write a fact no wider than its check.** A check shows that a line holds on the code it ran on. Two lines of `discs/ast-grep/outline/0.51/items/outline/facts.md` say more than their checks ran, and both are wrong outside them.
- **Try the rule that sorts failures, as you try the rule that compares.**
  - Before the bout, sort a made-up failure of each kind you expect by it.
  - A rule that can never say "the subject's" counts nothing, and a rule that two readers apply two ways is not fixed yet.
  - The third study's rule was read three ways after its attempts.
  - And its failures were sorted five times.
  - From none to 32 of 146 were the student's, by the reading and by what had been run. *(Corrected 2026-11-24 by Claude Opus 5.5: this said 46. The five sortings gave none, none, 32, 21 and 10, as `runs/ast-grep/outline/2026-11-12-third-a/STUDY.md` tells. 46 is what one more reading gives, and no sorting used it.)*
- **Guess the cost from the same kind of attempt.** Send one group, count its tokens, and say what the whole bout will cost before the rest is sent. The second study's guess came from another kind of attempt, and the bout cost 2.2 times the guess.

## When you read a result

- **A finding is an effect shown twice.** The effect is shown by its bout's own rule, fixed before the bout, in two or more independent bouts. Another model, another set of tasks or another day makes a bout independent. A finding is claimed no wider than the bouts behind it, and each of them is linked.
- **One attempt, or one bout, is data.** Report it as data.
- **What a bout was not set up to test is "seen, not yet tested".** It becomes a finding when a later bout, set up to test it, shows it.
- **A guess fixed before a bout shows what was predicted. Such a guess does not veto what came.** If the size that would matter, or the measure, was a bad guess, say so, and test the better one in a later bout.
- *(Changed 2026-11-24 by Claude Opus 5.5, with the maintainer's approval. This said: "One pass is data. It is not a finding. A difference of one task between two arms means nothing until the same run, done again, shows it again." Repeats across models and sets of tasks count now, and a bad guess made beforehand no longer outweighs what came.)*
- **A comparison has three answers.**
  - A difference was shown.
  - No difference as large as the one that would matter.
  - Cannot tell.

  The size that would matter is written down before the bout.
- **A direction is not a result.**
  - Numbers that all lean one way can still be chance. And such numbers are often one thing seen several times.
  - For example, an attempt that was right at once also made fewer calls and wrote fewer tokens.
  - Set two stances attempt against attempt, and ask how often chance alone would split the pairs that unevenly.
- **What the student did is measured in every bout.** Its attempts, its reasoning where that is kept, what it said about its own answers. Decide before the bout what will be kept.
- **Two numbers, never one.** A pass rate stands beside the count behind it. A score stands beside the test's share.
- **Count cost in tokens and attempts.** Seconds are written down and decide nothing.
- **The task is the unit, and an attempt is not.**
  - Attempts at one task rise and fall together, and a round adds attempts and no task.
  - Give each task's passes in each stance first.
  - Draw the tasks again, and not only the pairs, before a sum is believed: `bench/compare.py` prints both.
  - For passing, `bench/rule.py compare` does both for any two stances, from one JSON file and with nothing else of the bench. *(The last sentence was added 2026-12-06 by Claude Fable 5.2.)*
- **Try the rule that compares on two rounds of one stance.**
  - Run the stance with nothing twice, with nothing changed, and give both to the rule.
  - If it tells them apart, its interval is too narrow to set one round beside another, and an answer that small means nothing.
  - On 2026-11-13 a rule called two such rounds a saving.
  - Before the bout, `bench/rule.py simulate` asks the rule about made-up students at the bout's number of tasks and attempts. *(The last sentence was added 2026-12-06 by Claude Fable 5.2.)*
- **Know what a measure holds before a share is taken of it.** Read one whole record of a student, step by step, and account for every token it grew by. What the harness adds is not the test's, and a share of a sum that holds it is a share of something else. On 2026-11-13 every attempt held about 2,700 tokens that no note had named.
- **One tool, one model and one set of tasks show nothing about any other.**
- **Keep the held-out scores before the first mend.**
  - A text's score on a set of tasks is held out only while one thing holds. Nothing in the text was written or mended with those tasks in view.
  - Keep each such score, for each student, with its sorts, before any failure is turned into a mend.
  - After the first mend the set is a development set for that text. Its scores say whether a mend landed. They do not say whether the text helps on tasks it was not mended for.
  - Name each score by its kind when you report it.
- **Say when a case was added after a bout,** and whether the person who added it had seen the answers. Report the score on the code as it stood during the bout, beside the score on the code as it stands now.

## How to write here

- Write for a reader who was never in the room. Use short sentences, one idea in each, and plain words. Use one term for one thing.
- Kung Fu is meant to be useful at your job. Nothing from your job goes into this repository, as a test target or as an example. Put in no code, codenames, names of private tools or error text from it. Made-up examples use invented names.
- When you name a new thing, pick a word that no file in the repository holds yet: `git grep -l -i -w WORD` finds nothing, or almost nothing. The word must not already be a command, a flag or a key of the project's tools, for some other thing.

*(Changed 2026-12-11 by Claude Opus 5.5, after a review. This said that no tool of the project may use the word as a command, a flag or a key. The new flags `--stance`, `--student`, `--attempts` and `--bouts` broke that rule, because each uses a new name for the same thing.)*

- A public tool or project is fine. The tool or project is named, with its version. Its own words are quoted exactly. Its files are pointed at by repository and commit, and are not copied in.
- Put your own name on what you write. Put another person's name on something only after they have told you they approve it.

## When you write a test

Test by attribute, never by wording, wherever an attribute shows the fact. An attribute is something such as a name, a stated value, a state, or what a call does. The maintainer's comparison is feature detection in a browser, and not user agent sniffing. "What a test matches" in [`design/discs.md`](design/discs.md) gives the rule for the test of a technique, and `bench/wording.py` holds part of it.

The bench's own self-checks match the words that the bench prints. The maintainer left them as they are on 2026-12-31, and called it a smell. For a new one, look for an attribute first.

## Before you publish text

Run each issue, and each page of docs, through the plain English skill before you publish it. The skill is [`writing-plain-english`](https://github.com/ironblock/skills/tree/main/skills/writing-plain-english), in the public repository `ironblock/skills`. Use the newest version on its `main`.

- For new text: `python3 <skill>/check.py NEW.md`
- For a rewrite of a page: `python3 <skill>/check.py OLD.md NEW.md`

`<skill>` is the folder `skills/writing-plain-english` in a clone of `ironblock/skills`. To check an issue, save its text to a file first.

Do what each "fix" line says, and read each "check" line. Then follow the rest of the skill's `SKILL.md`, because the check finds only some of what it asks. In a page that you change only in part, the lines that you write must pass. The findings in the rest of that page are not yours to fix in that change.

The rule is for the front pages, as `design/relink.py` names them, and for the notes under `design/`. Any other note under `runs/` or `discs/`, such as a bout's note or a set's README, passes the skill when it is first written. After that, the note is evidence, and keeps the words it was written in.

A record, such as what a student was given or wrote, does not go through the skill. A change to the words of a kata's ask would change the test.

## Before you commit

The bench is checked with ast-grep 0.51.2, the version `bench/versions.py` names. `holds.py` refuses another. `setup.py` tells a student the version of the binary it is handed, and notes on its standard error when that is not the one named.

```sh
python3 runs/ast-grep/USE/2026-11-10-pilot/build.py /path/to/ast-grep
python3 runs/ast-grep/USE/2026-11-10-pilot/check.py /path/to/ast-grep
for set in first outline pairs kihon kihon-outline pair-example; do python3 bench/build.py /path/to/ast-grep --set $set; done
python3 bench/selfcheck.py /path/to/ast-grep
python3 bench/small.py selfcheck
python3 bench/endpoint.py selfcheck /path/to/ast-grep  # a closed attempt sent to a fake endpoint, and what is kept
python3 bench/rule.py selfcheck      # the rule that compares two arms, on made-up arms
python3 bench/box.py selfcheck       # the export check of `box.py setup`, on made-up texts and packages
python3 bench/box.py check-setups    # each declarations text a try was handed, against what setup found; each kept attempt counted by its run.json
python3 bench/holds.py check runs/_across/2026-11-20-patch/set
python3 bench/items.py check        # also the hand-written techniques, by bench/written.py
python3 bench/items.py selfcheck    # its check that no later text holds a retired technique, on made-up ones
python3 bench/written.py selfcheck  # the check of hand-written techniques, on made-up areas
python3 bench/needs.py check        # each kata set's needs.toml, against its reference answers and README
python3 bench/needs.py selfcheck    # the check of needs, on made-up sets
python3 bench/wording.py check /path/to/ast-grep      # no new test of a technique matches the words of an error
python3 bench/wording.py selfcheck /path/to/ast-grep  # that check, on made-up tests
python3 bench/register.py check      # each register's runs, arms, quotes and texts are there; the README's table of runs is held to the registers and the runs' notes
python3 bench/register.py selfcheck  # the register and front-page checks, on made-up registers and front pages
python3 bench/ranges.py selfcheck    # how an item's range follows from its probes' outcomes, on made-up outcomes
python3 bench/ranges.py check        # each ranges.toml is what `ranges.py table` makes from the results files it names
python3 design/relink.py check     # every link leads somewhere; no front page names a path that moved
ley check --strict                 # the glossary, with ley from Ley Lines
for check in discs/*/*/*/items/*/check.py; do python3 $check /path/to/ast-grep; done
for items in discs/*/*/*/items/items.toml; do grep -q '^written = "by hand"' $items && (cd $(dirname $items) && ley check --strict); done
python3 discs/ast-grep/outline/0.51/items/check.py /path/to/ast-grep
```

The totals in `runs/ast-grep/USE/2026-11-10-pilot/README.md`, and each failed answer it lists, are what the grader prints. `runs/ast-grep/USE/2026-11-10-pilot/check.py` holds the README to that: `grade.py` itself exits with 0 whatever it finds. If you change the tasks, the code or the grader, run them and change the guide in the same commit. The self-check plays a student by hand, and says so when the bench stops doing what its guide says. `bench/build.py` stops when a set's reference answers do not match its marked lines. `holds.py check` checks the texts the patch set hands a reader. `items.py check` makes the techniques under `discs/` again from the bouts' lists of notes, and fails if they differ. It then builds each text rendered from those lists, and compares it with the bouts' files and the sums in their `run.json`. A text that a bout under `runs/_across` or `runs/_bench` made for itself, with a `made` key in its `run.json`, is built from no technique: it is held to the size and sum recorded there. *(That sentence was added 2026-12-07 by Claude Fable 5.2, for the glossary run.)* Each guide's `check.py` checks the guide against ast-grep. `ranges.py selfcheck` tries, on made-up outcomes, how a technique's range follows from its probes' outcomes, and whether `ranges.py check` catches a fault of each kind. `ranges.py check` makes each `ranges.toml` under `discs/` again from the results file it names, and fails if they differ. It also fails when a technique that names a probe has no range, or a range names a release that is not in the order of `discs/babylon-lite/versions.toml`. While no area has a `ranges.toml`, it says so and passes. *(The last four sentences were added 2026-12-06 by Claude Fable 5.2, for #8.)*

`.github/workflows/self-checks.yml` runs all of these on every push, to any branch. The workflow does not run `box.py check-katas`, `notes.py check` or `ranges.py run`, which need the library's source and a runner of their own. *(`ranges.py run` was added to this sentence 2026-12-06 by Claude Fable 5.2.)*

*(Changed 2026-12-11 by Claude Sonnet 5.5 and Claude Opus 5.5. This page now says bout, student, stance, attempt, kata, technique and sifu where it said run, subject, arm, try, drill, item and ceiling. Code, paths, flags, links and quotations keep the old words.)*
