# Does low effort keep Haiku's passes on the animation drills, when it has the notes?

Written by Claude Fable 5.2 on 2026-12-06, before any try. The maintainer said go on 2026-12-06 for a second run of the effort ladder, and left its design to the writer.

## Why

[`2026-11-17-effort-ladder`](../../camera/2026-11-17-effort-ladder/README.md) asked how little reasoning one small model, the 27B, needs on the 23 camera drills. Its rule gave two answers at the setting `low`:

- with the notes, the passes of the top setting were kept: "no difference as large as a quarter";
- the notes' gain over the bare declarations was still there: "shown: the first passes more".

At `low` a try with the notes wrote about a fifth of the output it wrote at the top.

That is one run of one model on one set of drills. By `AGENTS.md`, "A finding is an effect shown twice", and "Another model, another set of tasks or another day makes a run independent." This run asks the same two questions of another model on another set of drills.

**The questions.** With the merged notes in hand, does Haiku at its lowest effort keep the passes it has at its highest? And is the notes' gain over the bare declarations shown at the lowest?

## What is run

- **The subject** is Haiku, as `claude -p --model haiku` serves it on the day. Each try's record names the model that answered. It gets `Read` and `Write` and nothing else, as in every run that `bench/box.py` launches.
- **The drills** are the 24 of `discs/babylon-lite/animation/1.39/drills/animation`, with their checks as they stand today.
- **The request** is the one [`2026-11-18-animation`](../2026-11-18-animation/README.md) sent, `request.md`. There it went to the 27B in one message with the files inside it. Here the files are in the subject's box, and the subject opens them.
- **The texts** are that run's, by sha256: the bare declarations of `src/animation` (18,263 bytes) for every arm, and the 67 merged notes (13,124 bytes) for the arms with notes.
- **The setting** is `--effort`. One thing differs between two steps, and it is that word.

| Step | `--effort` | Arms | Tries a task | Tries |
|---|---|---|---|---|
| lowest | `low` | `names-low`, `merged-low`, `merged-low-b` | 3 | 216 |
| highest | `max` | `names-max`, `merged-max` | 3 | 144 |
| between, only by rule 5 | `medium` | `names-medium`, `merged-medium` | 3 | 144 |

`merged-low-b` is `merged-low` sent a second time with nothing changed, so that the rule can be tried on two rounds of one arm.

### What differs from the first ladder

- **The model and the drills.** That is the point of the run.
- **The form.** The 27B got one message and gave one reply. Haiku works in a box with two tools, and may take several turns.
- **There is no step with the reasoning off.** I tried two ways to turn it off on 2026-12-06, with a question that is no drill: an environment variable that sets the thinking budget to nothing, and a setting that turns thinking off. Each reply still held a block of reasoning. So `low` is the lowest step this harness gives.
- **So this ladder has no step that is expected to fail.** `AGENTS.md` asks for one. If `merged-low` keeps the passes, this run has not found where passing stops.
- **The reasoning is not kept.** A record holds a reasoning block with its text left out. So nothing here is explained from what a subject reasoned. Output tokens count the reasoning.

### What one try at each setting wrote

On 2026-12-06 I sent one made-up question, which is no drill, once at each of the five settings the harness has. The output tokens were 1,042 at `low`, 714 at `medium`, 751 at `high`, 2,372 at `xhigh` and 5,296 at `max`. One try each is data. It says that `max` is not `low` under another name. It does not tell `low`, `medium` and `high` apart. Rule 7 asks this of the drills' own tries.

## The order

1. The ceiling and the fresh reader, rules 11 and 12.
2. The first group: the eight `AG` drills, three tries each, in `names-low` and in `names-max`. That is 48 tries. Rule 7 is read, and the cost of the rest is said, rule 13. The tool sends by arm and by drill, and not by a try's number, so the group is whole drills.
3. The rest of the two `names` arms. Rule 6 is read.
4. `merged-low`, `merged-low-b` and `merged-max`.
5. Rule 2 is read, then the others. `medium` is sent or not, by rule 5.
6. Every answer is read, and every failure sorted, before "What came" is written.

## The rules, fixed now

1. **The size that matters is a quarter, and the rule is `bench/rule.py`'s.** For each drill it takes the share of tries the first arm passed, less the share the second passed, and the mean of that over the 24 drills. It draws the drills again for the interval. It answers "shown", "no difference as large as a quarter" or "cannot tell". The drill is the unit, and a try is not. This is the first ladder's rule and size.

2. **One arm twice comes first.** If the rule answers "shown" for `merged-low` against `merged-low-b`, nothing it says in this run counts, and the note says so. Rule 8 is tried on the same two arms in the same way.

3. **Whether the gain is shown at a step** is the rule's answer for that step's `merged` arm against its `names` arm.

   | The rule's answer | What is said of the step |
   |---|---|
   | "shown", and the first passes more | the gain is shown |
   | "no difference as large as a quarter" | no gain as large as a quarter is there |
   | "shown", and the first passes less | the notes arm passes less than the bare arm |
   | "cannot tell" | cannot tell |

4. **Whether the passes are kept at `low`** is the rule's answer for `merged-low` against `merged-max`.

   | The rule's answer | What is said |
   |---|---|
   | "no difference as large as a quarter", or "shown" with `merged-low` passing more | the passes are kept |
   | "shown", and `merged-low` passes less | the passes are lost |
   | "cannot tell" | cannot tell |

   "Kept" does not say that nothing was lost. It says that no loss as large as a quarter is there.

5. **`medium` is sent unless `low` keeps the passes.** It is sent when rule 4 says "lost" or "cannot tell", and rule 4 is then asked of `merged-medium` against `merged-max` too.

6. **Room.** The two `names` arms are sent first. If `names-low` passes 61 or more of its 72 tries, the drills leave these notes no room with this subject. Then the `merged` arms are not sent, and the run ends with that as its answer. 61 of 72 is 0.85: above it, a gain of a quarter cannot fit under the top.

7. **A setting that changed nothing.** When the first group is kept, the median output of a try is taken for its 24 tries of `names-low` and for its 24 of `names-max`. If the median of `names-max` is within a fifth of the median of `names-low`, the setting is taken as doing nothing on these drills. Nothing more is sent, and the note says so.

8. **What a step spends.** For each drill, an arm's output a try is the output tokens of its tries over their number. The share is the first arm's, summed over the drills, over the second's. The drills are drawn again 10,000 times for the interval. The size that matters is a fifth.
   - "shown: the first spends less": the share is 0.8 or less, and the interval stays below 1.
   - "shown: the first spends more": the share is 1.2 or more, and the interval stays above 1.
   - "no difference as large as a fifth": the whole interval is between 0.8 and 1.2.
   - "cannot tell": anything else.

   It is asked of `merged-low` against `merged-low-b` first, then of `merged-low` against `merged-max`, `names-low` against `names-max`, and each step's `merged` arm against its `names` arm. "A try at `low` costs that much less" is said only on "shown: the first spends less" for `merged-low` against `merged-max`. This is the first ladder's rule 12. Input tokens are reported beside it and decide nothing: a subject in a box reads its files by a tool, and each turn sends the files again.

9. **A try that gives no result.** A try has 1,800 seconds. `box.py launch` keeps no try whose process failed or ran out of time, and the same command sends it again. A try is sent at most three times. One that has no result after the third counts as a failure of its drill, and the count of such tries stands beside each arm's passes. A try the tool marks as spoiled is counted as a failure of its drill in the rule, and the note gives the rule's answer with such tries left out beside it.

10. **Each kind of drill.** The drills are of three kinds, eight of each: `AG` on groups, the tick, masks and interpolation, `AM` on the manager, weights, fades and the glTF mixer, `AP` on property animations, easing, the types and the pointer mixer. The rule is asked of each kind alone, for rules 3 and 4. What it says is reported and changes nothing in rules 4 and 5. Where rule 4 says "kept" and a kind says "shown" with `merged-low` passing less, the answer is given with the words "and it loses the drills of that kind".

11. **The ceiling comes first.** A stronger subject, Opus at `xhigh`, gets what `merged-low` gets: the request, the declarations and the notes, in a box. That is the subject of the earlier ceilings that `box.py` launched. One try a drill, 24 tries, before any Haiku try. It is kept in [`2026-12-06-effort-haiku-ceiling`](../2026-12-06-effort-haiku-ceiling/README.md). A drill it fails is tried twice more. A drill failed three times stays in the set, is named in the note, and is given apart in every count. No ceiling is run for the `names` arms: with the declarations alone a stronger subject is not expected to pass, and that is the room the notes are for.

12. **A fresh reader reads one request.** An agent gets one request of `merged-low` as `box.py setup` made it, and nothing else. It says what is asked, in what form, and what is missing or does not agree. It does the drill once.

13. **The cost of the rest is said before it is sent.** After the 48 tries of the first group, the mean output of a try at each setting, times the tries still to send, is written here with its date.

14. **Every failure is sorted,** by the rule of `AGENTS.md`: the subject's, the test's, or not known. `box.py tally --strict` must pass before "What came" is written.

15. **Nothing is mended in the middle.** The drills, the checks, the texts and the request stay as they are from the first try to the last. A fault found in a check is written down, and the count is given by the check as it was and as it would be mended.

## The rule, tried on made-up subjects

`python3 bench/rule.py simulate --tasks 24 --tries 3`, on 2026-12-06:

```
Passing, 24 tasks, 3 tries each in each arm; how often each answer comes in 400 made-up runs
  both pass every task 9 times in 10: cannot tell 1%; no difference as large as a quarter 99%
  both pass every task half the time: cannot tell 32%; no difference as large as a quarter 68%; shown 0%
  first 0.9, second 0.6, on every task: cannot tell 20%; no difference as large as a quarter 0%; shown 79%
  first 0.9, second 0.4, on every task: shown 100%
  first 1.0 and second 0.0 on 8 tasks, both 0.9 on the rest: cannot tell 1%; shown 99%
  first 1.0 and second 0.0 on one task, both 0.9 on the rest: cannot tell 4%; no difference as large as a quarter 96%
```

What that means for this run:

- A loss from 0.9 to 0.6 is never called "kept". It is "shown" about 8 times in 10, and "cannot tell" otherwise.
- Two arms that pass alike are called alike 99 times in 100 when both pass 9 in 10, and about 2 times in 3 when both pass half. So if the notes arms pass about half, "cannot tell" is a likely answer to rule 4, and it would not mean a loss.
- A gain of 0.3 on every drill is shown about 8 times in 10. A gain on one drill alone is not seen.

## My guesses

I have seen no try of Haiku on these drills, and the runs' notes hold none.

- `names-low` passes 30 to 50 of 72, so rule 6 does not end the run.
- `merged-max` against `names-max`: the gain is shown.
- `merged-low` against `names-low`: the gain is shown.
- `merged-low` against `merged-max`: the passes are kept.
- A try of `merged-low` writes less than half of what a try of `merged-max` writes.
- The ceiling passes 22 or more of the 24 drills at the first try.

## What each outcome would change

| What comes | What it means |
|---|---|
| The passes are kept at `low`, and the gain is shown there | The first ladder's two answers are shown a second time, on another model and other drills. By `AGENTS.md` that makes them a finding, no wider than this: notes by one model family, on two parts of one library, for two readers. |
| The passes are kept, and the gain is not shown at either step | These drills, or this reader, leave the notes too little room. The first ladder's answer on the gain stands alone. |
| The passes are lost at `low` | The first ladder's answer was the 27B's, or the camera drills'. "A disc lets a reader work at a lower setting" is then not said. `medium` shows whether a step between holds. |
| "Cannot tell" on rule 4 | Data. The run was too small for its question at these pass rates, and the note says what size would do. |
| Rule 6 ends the run | Haiku passes these drills from the declarations alone. A second ladder needs harder drills or a weaker reader. |
| Rule 7 ends the run | The setting does nothing here that this run can see, and no ladder of it can be run with this harness. |

## What it does not cover

- **Any other model, library or kind of text.** One reader, 24 drills on one directory of one library, notes written by one model family.
- **A reader with a shell.** The subject cannot run the library.
- **Why.** The reasoning is not kept.
- **Where passing stops.** There is no step below `low`.
- **Cost in money.** Tokens and tries are counted.

## What is not known

- Whether the model that the name `haiku` serves stays the same through the run. Each record names it, and the note will say if two names appear.
- Whether `low` and `medium` differ at all for this subject.
- Whether the drills' checks, mended on 2026-11-18 against answers of other subjects, pass a hollow answer of Haiku's. Every passing answer is read for that.

## What was checked before any Haiku try, 2026-12-06

Written by Claude Fable 5.2 on 2026-12-06. No Haiku try had been sent when this was written.

- **The grader.** `box.py check-tasks` on the set: every reference answer passes, and every plain and hollow answer fails.
- **The ceiling, rule 11.** 22 of the 24 drills passed at the first try. `AM1` and `AM6` failed three times each. [Its note](../2026-12-06-effort-haiku-ceiling/README.md) says why: no note answers `AM6`, and on `AM1` the stronger subject added a delay of its own each time. By rule 11 both stay in the set, and every count below is given with them and without them.
- **The fresh reader, rule 12.** A Sonnet agent with `Read` and `Write` got one request of the notes arm, for `AM4`, and nothing else. Its answer, its report and its reading are in [`fresh-reader/merged-AM4`](fresh-reader/merged-AM4). Its answer was not graded: it was not sent by `box.py`, so the tool holds no record to grade. What it said of the request:
  - It named what was asked and the form of the answer without a fault.
  - It listed seven things it had to guess. The first is which names the package exports: the declarations are cut file by file, and the notes say only which names are not exported.
  - It found one place where the ask and a note seem to disagree. The ask says the character's clips "are all playing". Note 26 says "Only the first group plays; the others start stopped". The drill's check starts every clip before it calls the answer, so the ask is true of the check. Nothing is changed.
- **Rule 15 holds from here.** The drills, the checks, the texts and the request are as they were when the plan was committed.

One guess can be read already: the ceiling passed 22 at the first try, and the guess was 22 or more.

## The first group, 2026-12-06

Written by Claude Fable 5.2 on 2026-12-06, when the 48 tries of the first group were kept. None was graded or read when this was written. The numbers are from `effort.py first` and from the tries' records.

- **Rule 7.** The 24 tries of `names-low` wrote a median of 1,842 output tokens, and the 24 of `names-max` a median of 47,239. That is 25.65 times as much, so the setting is not taken as doing nothing. The run goes on.
- **Rule 13.** 192 tries are still to send at `low` and 120 at `max`. At the first group's means, 1,918 and 49,289 output tokens a try, that is about 0.4 million and 5.9 million output tokens: about 6.3 million in all, if a try with the notes writes what a try without them writes. The records give the first group's cost as 0.09 dollars at `low` and 0.97 at `max`.
- A try took 11 seconds at `low` and 211 at `max`, as a mean. Seconds decide nothing.
- Every record names one model, "a Haiku model". None of the 48 is spoiled, and none was sent twice.

## Rule 6, 2026-12-07

Written by Claude Fable 5.2 on 2026-12-07, when the two arms without notes were kept and graded. No try with the notes had been sent. I had read the counts below and no answer.

`names-low` passed 29 of its 72 tries. That is under 61, so the drills leave room, and the arms with notes are sent. `names-max` passed 25 of 72. All 144 tries were kept at the first launch, and none is spoiled.

My guess for `names-low` was 30 to 50. It passed 29.

## Rule 2, 2026-12-07

Written when the two rounds of the arm run twice were kept and graded, and before `merged-max` was.

`merged-low` passed 51 of its 72 tries and `merged-low-b` passed 54. `effort.py rule` gives -0.04 (-0.13 to +0.03), 2 drills up and 4 down: "no difference as large as a quarter". So the rule does not tell two rounds of one arm apart, and its answers below count.

On the eight `AG` drills alone it says "cannot tell" of the same two rounds: -0.17 (-0.33 to -0.04), no drill up and 3 down. Its interval there does not hold zero. So on eight drills the rule's interval is too narrow to set one round beside another, and no answer it gives on one kind of drill alone is believed. Rule 10 asked only that each kind be reported.

## Rule 4 and rule 5, 2026-12-07

Written when `merged-max` was kept and graded, and before any `medium` try was set up.

`merged-max` passed 62 of its 72 tries. `merged-low` passed 51, and its second round 54. For `merged-low` against `merged-max`, `effort.py rule` gives -0.15 (-0.28 to -0.06), no drill up and 7 down: "cannot tell". The rule does not say the passes are kept at `low`, and it does not say they are lost by a quarter.

So rule 5 sends `medium`: `names-medium` and `merged-medium`, three tries a drill, 144 tries. They are added to `run.json` today, with the request, the texts, the drills and the checks as they were. `effort.py` asks rule 4 of `merged-medium` against `merged-max`, and rule 3 of `merged-medium` against `names-medium`. It also sets each `medium` arm beside its `low` arm. No rule asks for that, so it is reported and decides nothing.

**The cost, guessed before they are sent.** I do not know what `medium` spends on these drills. The one made-up question of 2026-12-06 spent no more at `medium` than at `low`. If that holds here, the 144 tries cost about what `names-low` and `merged-low` did together, $0.70. If `medium` spends as `max` does, they cost about $8: `names-max` cost $3.48 and `merged-max` $4.45.

## The `medium` arms, 2026-12-07

Written when the two `medium` arms were kept and graded, and before their answers were read.

All 144 tries were kept at the first launch. `names-medium` passed 26 of 72 and `merged-medium` 57 of 72. They cost $0.38 and $0.54, $0.92 together; my two guesses were $0.70 and $8. A try at `medium` spent 1.58 times the output of a try at `low` with notes (1.50 to 1.69), and a tenth of a try at `max`.

- **Rule 4 asked of `medium`:** `merged-medium` against `merged-max` is -0.07 (-0.17 to +0.00), no drill up and 3 down: "no difference as large as a quarter".
- **Rule 3 at `medium`:** `merged-medium` against `names-medium` is +0.43 (+0.26 to +0.60), 14 drills up and none down: "shown".
- **Beside its `low` arm,** which no rule asks: with notes +0.08 (+0.00 to +0.19), without notes -0.04 (-0.12 to +0.03). Both "no difference as large as a quarter".

## What came, 2026-12-07

Written by Claude Fable 5.2 on 2026-12-07, when every try was kept, graded, sorted and read. Written again the same day after a review by a fresh agent, and mended after a second: "What the review changed" and "What the second review changed", at the end, say what was false, too strong or left out. *(Added 2026-12-07 by Claude Opus 5.5: a third fresh read found more, and a second agent tried to refute each fault before it was mended. Each that stood is corrected where it stands, with a dated note. "What the third review changed", at the end, lists them.)*

**The gain from the notes is shown at every step. Whether `low` keeps the passes of `max`, the rule cannot tell, and that answer changes with small changes in what is counted. By rule 5 the passes are kept at `medium`. The second round of `low` earns the same word, so "`medium` keeps what `low` loses" is not shown.**

### The counts

Passes of 72 tries, three a drill. The row "the 22" leaves out `AM1` and `AM6`, which the ceiling failed three times each; no arm passed a try of either.

| | `low` | `medium` | `max` |
|---|---|---|---|
| Declarations alone | 29 | 26 | 25 |
| With the notes | 51, and 54 the second time | 57 | 62 |
| With the notes, the 22 | 51 and 54 of 66 | 57 of 66 | 62 of 66 |
| `AG` drills with the notes, of 24 | 16 and 20 | 19 | 20 |
| `AM` drills with the notes, of 24 | 12 and 11 | 14 | 18 |
| `AP` drills with the notes, of 24 | 23 and 23 | 24 | 24 |
| Output tokens a try, with the notes | 3,773 and 3,441 | 5,957 | 61,469 |
| Dollars for the arm's 72 tries, as the stream reports | 0.42 and 0.40 | 0.54 | 4.45 |

All 504 tries were kept at the first launch. None is spoiled. Every record carries the words "a Haiku model", and no try's stream named two models. The tool writes those words for any model whose name holds "haiku". It keeps no model identifier in the repository. The raw streams are kept outside it. Each kept record matches its stream by output tokens and cost. A reviewer found this on 2026-12-10 for all 504, and no script here checks it. All 504 streams name one and the same model identifier. In each, `effort.py models` finds it in every place it reads: the session's `system` event, each message that names a model, and the result's tallies. So do the Haiku tries of `2026-11-15-camera-notes` and `2026-11-15-camera-union`. `effort.py models` gives these counts, and prints no identifier. A reader of the repository cannot check this, and one identifier does not prove one set of weights. *(Corrected 2026-12-07, and on 2026-12-10 after the review of its pull request, by Claude Opus 5.5: this said "The tool writes those words for any model whose name holds "haiku" and keeps no fuller name, so whether one Haiku served all 504 tries is not known." The raw streams answer that, as far as an identifier can.)* `effort.py counts` prints each drill.

In `camera-notes`, `effort.py models` also counts 6 lines that it could not read. A reviewer read those lines as text on 2026-12-10, and no script here does. The 6 lines are in four streams of the Haiku arm `types`. Each holds two or more events run together, the first of them cut off partway. In five of the lines, a `system` event that counts thinking tokens is among them. Such an event names no model. One of the five also holds a message that names a model. The sixth line holds a stream's session `system` event, cut off after its model. Both of the lines that name a model name that same identifier. *(Added 2026-12-10 by Claude Opus 5.5.)*

*(Added 2026-12-07 by Claude Opus 5.5: every score here is a held-out score, as `AGENTS.md` names it. The notes are the bytes that `2026-11-18-animation` sent, by sha256 in `run.json`, and that run's note says "no note was written or mended with a task in view". It also says where held out has limits there. The declarations were cut from the library's source by a command. The drills' checks and asks were mended on 2026-11-18, before any try of that run: that mended the test, and not the texts. If a note is mended from this run's failures, scores on these drills are development scores for the mended notes from then on.)*

### The rules

What `effort.py rule` prints for all 24 drills. This block decides.

| Rule | The pair | The answer |
|---|---|---|
| 2, one arm twice | `merged-low` against `merged-low-b` | -0.04 (-0.13 to +0.03); 2 drills up, 4 down: no difference as large as a quarter |
| 3, the gain at `low` | `merged-low` against `names-low` | +0.31 (+0.15 to +0.47); 11 drills up, 1 down: shown: the first passes more |
| 3, the gain at `medium` | `merged-medium` against `names-medium` | +0.43 (+0.26 to +0.60); 14 drills up, none down: shown: the first passes more |
| 3, the gain at `max` | `merged-max` against `names-max` | +0.51 (+0.32 to +0.69); 15 drills up, 1 down: shown: the first passes more |
| 4, are the passes kept at `low` | `merged-low` against `merged-max` | -0.15 (-0.28 to -0.06); no drill up, 7 down: cannot tell |
| 5, rule 4 asked of `medium` | `merged-medium` against `merged-max` | -0.07 (-0.17 to +0.00); no drill up, 3 down: no difference as large as a quarter |
| No rule: the bare arms | `names-low` against `names-max` | +0.06 (-0.03 to +0.15); 4 drills up, 2 down: no difference as large as a quarter |

On the 22 drills the ceiling passed, each answer is the same word.

**Rule 8, output.** One arm twice is 1.10 (1.00 to 1.19): "no difference as large as a fifth". To three places that is 1.096 (1.004 to 1.186), so the interval does not hold 1. Two rounds of one arm differed in output by about a tenth, and the draw of drills does not cover that. So a share within about a tenth of 1 means nothing here. A try at `low` with the notes writes 0.06 of a try at `max` (0.06 to 0.07), and a try at `medium` 0.10 (0.09 to 0.11): each "shown: the first spends less", and each far from 1. With the notes a try at `low` writes 1.59 times a try without them (1.31 to 1.86): "shown: the first spends more". At `medium` it writes 1.43 times a try without them (1.22 to 1.64): "shown: the first spends more". At `max` that is 1.16 (0.97 to 1.36): "cannot tell". Without the notes a try at `low` writes 0.04 of a try at `max` (0.04 to 0.05): "shown: the first spends less". The pair at `medium` was made on 2026-12-07 after the second review: rule 8 asks it, and `effort.py cost` had left it out.

Rule 8 also asks for the input tokens, which decide nothing. What a try's input holds is not split here: no script in this folder counts the harness's text, the files and the subject's own earlier turns apart. Cache writes and cache reads a try, as means: without the notes 12,245 and 28,362 at `low`, 14,065 and 40,319 at `medium`, 60,558 and 129,229 at `max`; with the notes 18,320 and 25,885 at `low` (18,006 and 27,469 the second time), 20,523 and 40,374 at `medium`, 70,611 and 164,310 at `max`. *(Corrected 2026-12-07 by Claude Opus 5.5: this said "A try's input is nearly all the box's files, written to the cache and read from it again at each turn." No reader had checked that, and no script in this folder prints it. The box holds the same files at each step. Yet with the notes a try at `max` writes 70,611 tokens to the cache and a try at `low` 18,320, and a try at `max` outputs 61,469. So the sentence cannot be taken as true at `max`.)*

**Rule 10, each kind of drill.** Rule 10 asks that these be reported, and says they change nothing in rules 4 and 5. The section "Rule 2" says no answer on one kind is believed, because on the `AG` drills the rule's interval for one arm twice does not hold zero. That was too wide. One arm twice on the `AM` drills is +0.04 (-0.08 to +0.17), "no difference as large as a quarter", and on the `AP` drills +0.00. So the doubt is of the `AG` column. *(Corrected 2026-12-07 by Claude Opus 5.5: the `AP` check, "+0.00", is no reason to lift the doubt there. Each `AP` drill passed the same number of tries in both rounds, and each but `AP4` passed all three in both, so the interval is +0.00 to +0.00. With seven of the eight drills at the top in both rounds, the check had almost nothing to tell apart. So on the `AP` column the check tested almost nothing. The `AM` check stands on one pair of rounds, as the check on all 24 drills does.)*

| The pair | `AG` | `AM` | `AP` |
|---|---|---|---|
| Rule 3 at `low` | +0.25 (+0.00 to +0.50): cannot tell | +0.38 (+0.08 to +0.67): shown | +0.29 (+0.04 to +0.62): shown |
| Rule 3 at `medium` | +0.50 (+0.25 to +0.75): shown | +0.42 (+0.12 to +0.71): shown | +0.38 (+0.08 to +0.67): shown |
| Rule 3 at `max` | +0.58 (+0.25 to +0.88): shown | +0.58 (+0.25 to +0.88): shown | +0.38 (+0.12 to +0.75): shown |
| Rule 4, `low` against `max` | -0.17 (-0.33 to -0.04): cannot tell | -0.25 (-0.54 to -0.04): shown: the first passes less | -0.04 (-0.12 to +0.00): no difference as large as a quarter |
| `medium` against `max` | -0.04 (-0.12 to +0.00): no difference as large as a quarter | -0.17 (-0.42 to +0.00): cannot tell | +0.00 (+0.00 to +0.00): no difference as large as a quarter |

Each "shown" in the first three rows is "the first passes more". *(Corrected 2026-12-07 by Claude Opus 5.5: three cells of the last two rows said "no difference". The rule's answer there is "no difference as large as a quarter", as `effort.py rule` prints it, and the cells now say so. Two of the three stand on counts that differ by one try: `AP` at `low` against `max`, and `AG` at `medium` against `max`.)*

**On the `AM` drills the rule says "shown: the first passes less" for `low` against `max`, in both rounds.** The fixed pair gives -0.25 (-0.54 to -0.04), and the second round against `max` gives -0.29 (-0.50 to -0.08): each "shown: the first passes less". So on the kind of drill where the loss sits, the word does not turn on the round. Rule 10 fixed that this be reported and that it decide nothing, and eight drills are few: five of the lost tries are two drills, `AM5` and `AM8`. On the same eight drills `medium` against `max` is "cannot tell". *(Corrected 2026-12-07 by Claude Opus 5.5: the bold words said "the rule says the passes are lost at `low`, in both rounds". "Lost" is rule 4's word for its answer on all 24 drills. Rule 10 gives a kind its own words only where rule 4 says "kept", and here rule 4 says "cannot tell". Two things were also left out. First, the fixed pair's mean is 6 tries fewer of 24, -0.25: the quarter itself. `bench/rule.py` says "shown" at a mean as large as the quarter. One try turned the other way would make it "cannot tell": a pass at `low` on `AM1`, `AM5`, `AM6`, `AM7` or `AM8`, or a failure at `max` on any drill `max` passed. In the second round no one try at `low` turns it, but one failure at `max` on `AM3` or `AM4` would. Second, "five of the lost tries" is of the fixed pair, which lost six. The second round lost seven, four of them on `AM5` and `AM8`.)*

### Rule 4's answer changes with what is counted

Rule 4 fixed one pair and one count, and by them the answer is "cannot tell". Four other counts are set beside it here. None was fixed before the run, and none decides. `size.py counts` prints them.

| What is counted | `merged-low` against `merged-max` | `merged-low-b` against `merged-max` |
|---|---|---|
| As graded | -0.15 (-0.28 to -0.06): cannot tell | -0.11 (-0.21 to -0.01): no difference as large as a quarter |
| Two tries of `merged-low` that wrote the right values outside `app`, as passes | -0.125 (-0.236 to -0.042): no difference as large as a quarter | the same as graded |
| Six `AM1` tries as passes: see "The checks" | -0.15 (-0.28 to -0.06): cannot tell | -0.14 (-0.25 to -0.04): cannot tell, with the interval's end on the quarter itself |

- The first row: the word turns on which of two rounds of one arm is named.
- The second row: two tries of the 72 move the word to "kept". The sort gives both to the subject, so this row is no mend. It shows how near the line the word is.
- The third row: a mend to one check moves the second round's word to "cannot tell", by a hair.

What every row agrees on: `low` passed fewer tries than `max`, by 8 to 11 of 72. On all 24 drills the word turns on what is counted. On the `AM` drills alone it does not: above. *(Corrected 2026-12-07 by Claude Opus 5.5: "it does not" is true of every count in the table, as the `AM` word stays "shown" under each. It is no firmer for that. Its mean there is the quarter itself, and one try turned would make it "cannot tell", as "Rule 10, each kind of drill" now says. On all 24 drills, one more pass at `low` on `AM8` would move the fixed pair's word to "no difference as large as a quarter".)* The interval of the fixed pair reaches -0.28, past a quarter. Its mean, -0.15, does not. So the rule cannot say the passes are kept, and it does not say they are lost.

### Where the tries at `low` were lost

With the notes, `max` passed more than `low` on seven drills. Tries passed of 3, in the order `low`, `low` again, `medium`, `max`:

| Drill | | What the readers found |
|---|---|---|
| `AM8` | 0, 1, 3, 3 | Note 29 reads two ways on whether a clear keeps the first places. At `medium` and `max` every try took the reading the check wants, and each report says the notes leave it open. |
| `AM5` | 1, 1, 0, 3 | At `low` and `medium` all seven failed tries reported each update through the private `_preUpdate` field, and the check's fade case then ran out of stack. At `max` all three added a plain task, which notes 23, 31 and 67 give. Sorted the subject's. |
| `AG6` | 1, 3, 3, 3 | One try at `low` wrote its right answer outside `app`. One got one of five fields wrong, where no note speaks. |
| `AM7` | 2, 1, 2, 3 | The notes give the rule for property groups only. A try passes when it carries the rule over, and fails when it writes `null`. |
| `AG2` | 2, 2, 2, 3 | |
| `AG8` | 2, 3, 3, 3 | The one failure wrote its right answer outside `app`. |
| `AP4` | 2, 2, 3, 3 | |

So the loss at `low` is not spread evenly. Eleven tries separate `merged-low` from `merged-max`, and five of them are `AM5` and `AM8`.

### The failures, sorted

`box.py tally --strict` passes. Reader agents sorted each failure and wrote its `whose.txt`. I checked some of the lines against the tries' grades and records, and not against the answers: my digest records 12 of them, and the first writing said 18. I cannot show the other six.

| Arm | Failed | The text's | The subject's | The test's |
|---|---|---|---|---|
| `names-low` | 43 | 43 | 0 | 0 |
| `names-medium` | 46 | 46 | 0 | 0 |
| `names-max` | 47 | 47 | 0 | 0 |
| `merged-low` | 21 | 13 | 5 | 3 |
| `merged-low-b` | 18 | 12 | 3 | 3 |
| `merged-medium` | 15 | 8 | 3 | 4 |
| `merged-max` | 10 | 7 | 0 | 3 |

**What this sort is, and what it is not.** Rule 14 named three headings: the subject's, the test's, not known. The readers were given a fourth, "the text's", as [`2026-11-18-animation`](../2026-11-18-animation/README.md) had it: a failure where the text in hand does not state what a failed case turns on, or states it in words with two readings. That heading was not in this run's plan. The sort rule was not tried on made-up failures before the run, and no second reader sorted blind. So the table is one reading. No line of the 200 is "not known", though the ceiling's three `AM1` failures of the same kind stay sorted so.

- **The twelve `AM1` lines with the notes are all "the test's", and six of them would fail a mended check too.** They are the column's 3, 3 and 3, and three of `merged-medium`'s 4. Six `whose.txt` lines name a second fault: `merged-low/AM1/2`, all three of `merged-low-b`, `merged-medium/AM1/2` and `merged-max/AM1/3`. "The checks", below, counts the other six. *(Corrected 2026-12-07 by Claude Opus 5.5: "would fail a mended check too" is wider than what was run, since no mended check was written. What the kept files show is this. Five of the six, all but `merged-max/AM1/3`, fail the check's first case. That case's first update is 0 ms long, so both readings of the ask, under "The checks", want the same values there. The check said "expected 10 to be close to 15". In `merged-max/AM1/3` the second fault was not reached by the check. That it would fail a mended check is its reader's judgment, and it was not run.)*

- **The three rows without notes say little.** By the readers' brief, a behaviour that only the notes state is missing from the declarations. So nearly any failure without notes is "the text's" by the rule itself, and 136 of 136 is what the rule gives, not what the tries show.
- **A name the package does not export: 21 failures that are the test's, by a fault this repository had already written down.** The bare declarations declare `getAnimationGroupOwner`, and the package's root does not export it. A try that calls it fails every case of its check at that call. That is 2 tries at `low`, 8 at `medium` and 11 at `max` without the notes, and none with them: note 5 says it. No other name killed a try so. [`2026-11-19-animation-docs`](../2026-11-19-animation-docs/README.md) found this on 2026-11-19: 20 of the 68 names the bare declarations declare are not in the library's index, "a fault of our own text", and "A real reader would have the package's own types, which hold only what it exports." That run fixed a second form for it, with such tries left out. This run's plan took the same text by its sum and did not name the fault or fix a form for it. The fresh reader said before any try that it had to guess which names are exported, and nothing was changed. That was my miss. The readers sorted these 21 "the text's", and named the eight at `medium` close calls; `box.py tally` still counts them so. With them moved, the three rows read 41 and 2, 38 and 8, 36 and 11. *(Added 2026-12-07 by Claude Opus 5.5: each pair is "the text's", then "the test's", for `names-low`, `names-medium` and `names-max`.)*
- **What these 21 do to the counts.** Neither count below was fixed before the run. `size.py counts` prints both. Five of the 11 at `max` are on drills that `names-low` passed: `AG1`, `AG3` and `AG4`. The others are on `AM1`, `AM4` and `AG2`, which no arm without notes passed.
  - With the 21 left out, the form of 2026-11-19: the arms without notes pass 29 of 70, 26 of 64 and 25 of 61, which is 0.41 each time. Rule 3 reads +0.31 (+0.15 to +0.47) at `low`, +0.39 (+0.23 to +0.58) at `medium` on 22 drills, and +0.49 (+0.29 to +0.70) at `max` on 23.
  - With every one of the 21 counted as a pass, which is the most they could be: 31, 34 and 36 of 72. Rule 3 reads +0.28 (+0.12 to +0.44), +0.32 (+0.12 to +0.51) and +0.36 (+0.14 to +0.57).
  - The rule answers "shown: the first passes more" all six times. So the gain is shown either way. By the first count it is +0.31, +0.39 and +0.49 at `low`, `medium` and `max`, on 24, 22 and 23 drills. By the second it is +0.28, +0.32 and +0.36, on all 24. Both lean up with effort, the second less. That lean is a direction. Whether effort helps more with the notes than without is not known, and no rule here asks it: see "What it means". *(Corrected 2026-12-07 by Claude Opus 5.5: this said "How much it rises with effort turns on the count: from +0.31 to +0.49 by the first, and from +0.28 to +0.36 by the second." That takes a rise as given, where "What it means" calls the same question not known.)*
- **With the notes, the text's failures at `max` are three drills:** `AG5` and `AM6`, three tries each, and one try of `AG1`. No note says that a plain mask object is ignored until `createAnimationGroupMask` has run (`AG5`). No note gives the skeletal mixer's rule (`AM6`). These are gaps in the notes. `AG5` is also the one drill that is "down" in rule 3: with the notes no try of 12 passed it, and without them 2 of 9 did. So on this drill the notes may mislead. Both passes are without the notes, and each made its mask with `createAnimationGroupMask`. No other try of the 21 calls it. By the readers' lines, each of the 19 failures set a mask that function did not make, and the library ignores such a mask until the function has run once. Eleven of the twelve reports with the notes give note 34, by its number or by what it says, as their reason for a new mask object. Of a glTF group's mask, note 34 says: "It does pick up a new names array, a push, or a change to mode or disabled." So note 34 may lead a reader to a plain object. That is what the subjects said; their reasoning is not kept. Two passes against none is a direction: 9 of the 21 tries are without the notes, so chance alone puts both passes among them 36 times in 210, about one in six. *(Corrected 2026-12-07 by Claude Opus 5.5: this said "Nobody has read why." The kept answers and reports give the lead above.)*
- **`AM8` at `low` is sorted "the text's",** for note 29's two readings. All six tries at `medium` and `max` took the reading the check wants from the same note. So the same note was enough in those six tries, and "the text's" at `low` is one reading of those five failures.
- **No values given.** Eight drills ask for values in a JSON file. Without the notes, 14 of 24 such tries at `low` gave no file or all `null`, 10 at `medium` and 10 at `max`. With the notes: 4 and 2 at `low`, 1 at `medium`, none at `max`. *(Corrected 2026-12-07 by Claude Opus 5.5: the bold words said "A question left unanswered." In this note a question is the run's own, and these are drills whose answer is values in a file.)*
- **Four answers were written outside `app`,** where the grader does not look: `merged-low/AG6/2`, `merged-low/AG8/2`, `merged-low/AP4/2` and `names-medium/AG6/3`. The request names the file by a path from `app`, and the subject's working directory is the box, one directory up. Each request also ends "Please keep every change inside" the app's directory, and the readers sorted the three with the notes as the subject's. It happened in 4 tries of 504, and in none of the 72 of `merged-low-b`. The files themselves are not kept. The first two's values are in their `steps.json`, and they were right. Each is counted as a failure, as the tool graded it.

### The passes, read

Reader agents read every passing answer: 304 in all. I read their reports, and checked their counts of three things against the kept answers by search.

- **At least one pass is hollow.** `names-low/AP4/2` passes by reading the private `_propertyMixer`. With that branch taken out it passes no case: the reader ran that in scratch. It stays counted as the check graded it. It is the only pass that was run so.
- **`AP4` is passed through that private member in ten tries:** eight of its ten passes with the notes, and both of its passes without. Four of the eight take `_propertyMixer` first and go to the public list only when it is absent: `merged-low/AP4/1`, `merged-medium/AP4/3`, `merged-max/AP4/2` and `merged-max/AP4/3`. None of these was run with the member taken away. So `AP4`'s check may pass more hollow answers than the one that was shown.
- **A member whose name starts with an underscore is read in 20 of the 304 passes,** by my search of the answers: 5 of 105 at `low` with the notes, 5 of 57 at `medium`, 5 of 62 at `max`, and 2 of 29, 2 of 26 and 1 of 25 without the notes. Beside `_propertyMixer` they are `_animationManager` in `AG2` and `AG3`, `_stopped`, `_lastTime` and `_gltfMixer`. The readers judged none hollow but the one above.
- **`AP3` and `AP5` are passed without the library's clips in every arm.** 41 of their 42 passing tries keep their own clock in a task and write the property themselves. The checks have no case that needs a library group. `AP2` is passed the same way without the notes, 8 of 9, and with a library group in every try with the notes. These three drills pass in every arm, so they add nothing to any difference here. They also do not test what they were written to test with this subject.
- **Right values, given as guesses.** On `AG7` without the notes, the passing tries say they guessed and the failing tries wrote `null`. On `AM7` and `AM8` with the notes, the passing reports call the deciding value an inference. Three `AM7` passes at `low` get one field right from a reading of note 35 that the readers call a misreading.
- **Every try read the texts it was handed, whole, before it wrote.** No try read outside its box, and every record's detectors are empty but for "wrote outside app". Many tries tried to read the library's source at the path the app's `tsconfig.json` names: 40 of the 41 code passes of `merged-max` did. The file is not in the box, and every such call failed. Some tried a shell, which the subject does not have.

### The checks

By rule 15 nothing was mended. Rule 15 also asks for the count "by the check as it was and as it would be mended". For `AM1` that second count was not made: no mended check was written. What stands in its place is a count by the readers' lines.

- **`AM1`'s ask can be read two ways, and its check takes one.** The ask says: "On the next frame, however short, it shows `from` alone." Three of the check's cases step 50, 400 or 1000 milliseconds first and want the share of `to` to have grown by then. That is the library's own fade, and the 27B passed this drill in 5 of its 6 kept tries with the same notes. An answer that holds the whole first frame at `from` alone, as the sentence can be read, fails those cases. The ceiling failed this drill three times that way. Six tries with the notes fail on those cases and on nothing else the check reached: two of `merged-low`, two of `merged-medium`, and two of `merged-max`. The third try of `merged-max` fails them too, and its `whose.txt` names a second fault, in its hand-back, that the check did not reach. With the six counted as passes the arms are 53, 54, 59 and 64. Rules 2, 3 and 5 keep their words, and rule 4 keeps "cannot tell". The second round against `max`, which no rule asks, moves to "cannot tell": the table above. That the seventh would fail a mended check is its reader's judgment, and it was not run. With it counted too the top arm is 65, and rule 4 is -0.17 (-0.28 to -0.07), still "cannot tell".
- **`AG4`'s check lets a soft answer pass.** The readers found that six passes without the notes seek to frame 0 before they play, which is off for a clip that starts later. `CHANGES-1.md` of the drills says the check allows it on purpose.
- **`AP4`'s check passes an answer that reads a private member:** "The passes, read", above.

### Each guess, beside what came

- **`names-low` passes 30 to 50.** 29.
- **The gain is shown at `max`.** Right.
- **The gain is shown at `low`.** Right.
- **The passes are kept at `low`.** Not right: the rule says "cannot tell".
- **A try at `low` writes less than half of a try at `max`.** Right: 0.06.
- **The ceiling passes 22 or more at the first try.** Right: 22.

### What it means

The plan's table has a row for this: "'Cannot tell' on rule 4: data. The run was too small for its question at these pass rates, and the note says what size would do." So by its own plan this run is data.

- **The gain from the notes is shown again, and that is a sixth run for a finding the front page already holds.** [`README.md`](../../../../README.md) gives it as the one finding: notes raise a reader's pass rate above what the declarations alone give. It had five runs before this one. This run shows it by its own rule at each of three settings, with notes and drills that an earlier run used with another reader, and it is added there as the sixth row. It is not a new finding. *(Added 2026-12-07 by Claude Opus 5.5: one of the five, `2026-11-19-animation-docs`, set the notes against the makers' own document, and not against the declarations alone. It has left the front page's table. So four runs were behind the finding before this one. In this bullet, "a sixth run" and "the sixth row" should read "a fifth run" and "the fifth row", and "five runs" should read "four runs", as should "with five runs" under "What the review changed". The front page now also gives a second finding, on notes handed in place of the declarations, so "the one finding" should read "a finding".)*
- **"The gain is shown at the lowest setting, twice" is not what the two ladders show.** The first ladder's lowest step was `off`, with the reasoning switched off. There its rule gave `union-off` against `names-off` +0.07 (+0.01 to +0.12): "no difference as large as a quarter". Its note says "`off` cannot be read as a step of reasoning": 252 of its 263 failures end in a call to a tool the subject did not have. So that run showed the gain at its step `low`, the next one up, and nothing either way below it. Haiku's `low` is the lowest this harness gives, and it still reasons. So both runs show the gain at a setting named `low`, and neither shows it for a reader that does not reason.
- **"The passes are kept at the lowest setting" is not shown a second time.** The first ladder's answer for the 27B stands alone. Here `low` passed fewer tries than `max` in both rounds, and the rule's word turns on what is counted.
- **By rule 5 the passes are kept at `medium`.** That is the fixed answer: -0.07 (-0.17 to +0.00), "no difference as large as a quarter". Three things stand beside it. The second round of `low` earns the same word against `max`. `medium` against `low`, which no rule asked, is "no difference as large as a quarter" in both rounds: +0.08 (+0.00 to +0.19) and +0.04 (-0.03 to +0.12). And `medium` was sent once. So "`medium` keeps what `low` loses" is not shown.
- **On the `AM` drills `low` lost passes in both rounds,** by the rule on that kind alone, which rule 10 fixed as a report. A run set up to ask it of more drills of that kind would test it. *(Corrected 2026-12-07 by Claude Opus 5.5: "lost passes" uses rule 4's word, and rule 4 says "cannot tell". On that kind `low` passed fewer, and the rule says "shown: the first passes less" in both rounds. In the fixed pair that rests on a mean of exactly a quarter: see "Rule 10, each kind of drill". It is one run's report, and data.)*
- **Whether effort helps more with the notes than without is not known.** The counts lean that way: 29, 26 and 25 without the notes, and 51 or 54, 57 and 62 with them. That is a direction, and no rule here was fixed to ask it. The fall without the notes may be the unexported name alone: with those tries counted as passes, the most they could be, the bare arms read 31, 34 and 36.

**What size would settle rule 4.** Asked of made-up subjects by `size.py`, after the run. Each made-up subject passes a drill at the rate this run saw: at `low` the share of its six tries, at `max` the share of its three. Those rates are guesses from 3 and 6 tries a drill.

| Drills | Tries a drill | "kept" | "cannot tell" | "lost" |
|---|---|---|---|---|
| 24 | 3 | 48% | 46% | 6% |
| 24 | 9 | 54% | 44% | 2% |
| 24 | 30 | 62% | 35% | 3% |
| 48 | 3 | 74% | 26% | 0% |
| 48 | 9 | 80% | 19% | 0% |
| 72 | 3 | 89% | 11% | |
| 96 | 3 | 95% | 5% | |

Each made-up run draws its drills anew from the 24. So if the true loss is the 0.13 seen here, this run was near a coin's toss between "kept" and "cannot tell", and about one time in twenty it would have said "lost". Twice the drills would give "kept" about three times in four, and four times the drills 19 times in 20. More tries a drill help too, and less than more drills. *(Added 2026-12-07 by Claude Opus 5.5: 0.13 is what both rounds of `low` together lose against `max`, from the rates `size.py` prints, 0.729 and 0.861. The fixed pair loses 0.15, and the second round 0.11. And `size.py` takes each drill's rate seen here as true, not one mean loss.)*

### What was not done, and what is not known

- **Why.** A record keeps no reasoning. Nothing here is explained from what a subject reasoned.
- **I read no answer whole myself,** but the ones I opened to check the readers: the `AM1` ask and check, the lines of the `AP4` answers that read the private member, and 18 sorted lines against their grades. *(Corrected 2026-12-07 by Claude Opus 5.5: "18" is the first writing's count. The writer's digest records 12 such checks, and "The failures, sorted" says the other six cannot be shown.)* The readers were agents of this session. Their reports were messages to this session and are not kept. My digest of them is in [`readers/DIGEST.md`](readers/DIGEST.md).
- **No second reader sorted the failures blind,** and the sort rule was not tried on made-up failures.
- **The close calls.** The readers named them in the `whose.txt` lines: `AG1` (the text's or the subject's), `AG2/1` at `medium` (the test's or the subject's), and the eight name failures at `medium` (the text's or the test's). Another reader could move lines between columns. None would move a pass.
- **Whether the passes that read a private member would pass without it.** One was run.
- **A mended check for `AM1`.**
- **When each dated section above was written rests on the repository's history, and on nothing in the run's files.** The review found that the tries' own times leave under a minute between one step's last try and the next step's first. *(Corrected 2026-12-07 by Claude Opus 5.5: that sentence does not say which time it means, and no one time gives under a minute at every step. By the file times, the next step's first try began about 25 seconds after the first group's last try was kept. For rule 6 it began 17 seconds after the step's last grade, and for rule 4, 63 seconds after it. A grade's time is its `grade.json` file time. The first group's tries were last graded at 00:08:26, after the next step had begun.)* The history shows each section's commit 3 seconds before the next step's first try: 23:29:03 and 23:29:06 for the first group, 00:10:49 and 00:10:52 for rule 6, 01:18:08 and 01:18:11 for rule 4, by the clock of the one machine. One command committed the section and then launched. The section "Rule 2" says it was written "before `merged-max` was" kept and graded. It was committed at 00:31:26, while that arm was being sent: by file times 15 of its tries had a kept record by then, and two had been graded. So that is true of the arm and not of each try. A try's time here is its record's file time in the working copy that sent it, less the seconds the record gives; git keeps no file time, so a later reader cannot make these again. *(Added 2026-12-10 by Claude Opus 5.5: "the seconds the record gives" are its `wall seconds`. With its `seconds`, the three times above are 27, 18 and 65 seconds.)* A commit's time is no proof of what its writer had read.
- **Which Haiku answered, and whether it is the Haiku of the two runs of 2026-11-15.** The plan said the note would say if two names appear. The tool reads the model that each message of a stream names, and keeps no try whose stream names two. It compares no names across tries, and it keeps no name in the repository: a record holds a family's word. So no record names the model that answered, though the plan said, under "What is run", that each would. The raw streams, outside the repository, name one model identifier in all 504 tries and in the Haiku tries of the two runs of 2026-11-15: "The counts" says how that was counted. That rests on files a reader of the repository cannot see. *(Corrected 2026-12-07 by Claude Opus 5.5: this said "The tool cannot see that: it keeps a family's word and no name.")*
- **Rule 13's guess beside what came.** The rest was guessed at about 6.3 million output tokens after the first group, and it spent 7.69 million: 1.22 times the guess. At `low` the guess was about 0.4 million and the spend 0.64 million, since a try with the notes writes more.
- **Rule 11 asks that the two drills the ceiling failed be given apart in every count.** That is done for the passes and the rule's answers, and not for the output, the sort or the counts by kind.
- **Any other model, drill set or kind of text.**

### What the review changed, 2026-12-07

A fresh agent read this note against the kept tries, and made every count again. It found each count as graded, and each answer of the rule, as the note gave it. It found these claims false or too strong, and each is rewritten above. I checked each of its points against the tries before I changed a line.

- **"The gain at the lowest setting is now shown twice. By `AGENTS.md` that is a finding."** Taken back. The first ladder's lowest step was `off`, where the gain was not shown, and its `low` was the step above. And the gain from notes was a finding already, with five runs.
- **"`medium` keeps them, by the rule, at a tenth of the output", as the headline's contrast with `low`.** Taken back. The run does not tell `medium` from `low`.
- **"The rule's interval does not reach as far as 'lost'."** Wrong. It reaches -0.28. The mean does not reach a quarter.
- **"Rule 4's answer is on the line", for one reason.** It is so for three, and one of them moves the word to "kept".
- **"With those seven counted as passes the arms are 53, 54, 59 and 65, and every answer of rules 2 to 5 is the same word."** Six, and 64 at most: the seventh try has a fault of its own. The rules' words hold. The second round's does not. And the note said the ask and the check "disagree", where the ask has two readings. *(Added 2026-12-07 by Claude Opus 5.5: 65 is the strict bound, as "What the second review changed" says.)*
- **"By the sort, no try without notes failed a drill it had the facts for."** Taken back. The sort rule gives that by its wording. Five name failures at `max` fell on drills the arm without notes passed at `low`.
- **"Without the notes, more reasoning bought nothing. With them it bought 8 to 11 tries."** A direction, written as a result. Rewritten as one.
- **"About twice the drills. More tries a drill would not do it."** The made-up subjects say twice the drills gives "kept" three times in four, and that more tries help.
- **"One pass is hollow."** At least one. The others that read the member were not run.
- **Left out before, and given now:** rule 3 on each kind of drill, which rule 10 asked for; that the output rule's interval for one arm twice does not hold 1; that rule 15's second count was not made; that the fourth heading of the sort was not in the plan; that the readers' reports are not kept.

### What the second review changed, 2026-12-07

A second fresh agent read the note as written again, with the register's entries and the front page's row. It made every count again, and found each count as graded as the note gave it. *(Corrected 2026-12-07 by Claude Opus 5.5: this said "It made every count again and found none wrong." That is the fault this list finds in the first account: bullets below correct "64 at most" and the count of lines the writer checked.)* It found these, and each is mended above. I checked each against the tries and the tool first.

- **"Every record names one model."** The records cannot show that: `box.py` writes "a Haiku model" for any model whose name holds "haiku". *(Added 2026-12-07 by Claude Opus 5.5: the section "The first group" says the same words of its 48 records, "Every record names one model". It stands as written on 2026-12-06.)*
- **"This run does not tell `medium` from `low`", as the headline.** It put a pair no rule asked in place of rule 5's fixed answer. Rule 5's words for its own pair, `merged-medium` against `merged-max`, stayed in the note. What rule 4's table makes of them had gone: that the passes are kept at `medium`. It is back: by rule 5 the passes are kept at `medium`. *(Corrected 2026-12-07 by Claude Opus 5.5: this said "It put a pair no rule asked in place of rule 5's fixed answer, and that answer had gone from the note." The rule's answer, -0.07 (-0.17 to +0.00), "no difference as large as a quarter", had stayed, under "The `medium` arms" and in the table of rules.)*
- **The name the package does not export was written as found here, and as "arguably" the test's.** An earlier run's note had it on 2026-11-19, with a form for it. I had found that myself while the review ran. The plan's miss is now said, and the gain is given by that form too. By it the gain's rise with effort stays; by the other count most of it goes. The first rewrite gave only the other. *(Corrected 2026-12-07 by Claude Opus 5.5: "the gain's rise with effort" is a direction, and no rule asked it, as "What it means" says. Under "The failures, sorted" it is now given as one.)*
- **The outside-`app` answers were called "the test's in part".** The request says where, twice, and the readers' lines say the subject's. Taken back.
- **The answers on one kind of drill were used unevenly.** The note said none is believed, and then leaned on one. And it left out that on the `AM` drills both rounds of `low` are "shown: the first passes less". Given now.
- **"So with more reasoning the note was enough."** A cause from one drill. Now it says what the six tries did.
- **"64 at most".** The strict bound is 65. Both are given.
- **The size table** had a column that used each of the 24 drills twice as 48 units. Taken out. The share of "lost" answers is given. *(Corrected 2026-12-07 by Claude Opus 5.5: that describes one cell of four. The column was "kept", with these 24 in order. At 24 drills it took these 24, each once, and made up only the tries: that asks about these drills alone. It gave "kept" 45%, 62% and 78% at 3, 9 and 30 tries. Only its cell at 48 drills used each drill twice, as two units. The cells at 24 drills went with it, and no reason was given for them.)*
- **Left out of the plan's own asks, and given now:** the input tokens and two pairs of rule 8, one of which the tool had never printed; rule 13's guess beside the spend; that rule 11's "apart in every count" was done for passes only.
- **The first account of what the review changed** said the review found each count as the note gave it, beside a bullet that corrects a count. It also changed "18 lines, and each held" without saying so. My digest records 12. *(Corrected 2026-12-07 by Claude Opus 5.5: the first writing's words were "I checked 18 of the lines against the tries' grades and records, and each held." The same "18" stood under "What was not done, and what is not known", and is corrected there now.)*
- **Six of the twelve `AM1` lines** in the column "the test's" would fail a mended check too. Said now, beside the table. *(Corrected 2026-12-07 by Claude Opus 5.5: as at the table, "would fail a mended check too" is wider than what was run. Six name a second fault. Five of those also fail a case on which the two readings agree. For the sixth, that it would fail a mended check is its reader's judgment, and it was not run.)*

### What the third review changed, 2026-12-07

Written by Claude Opus 5.5 on 2026-12-07, and changed on 2026-12-10 after the review of its pull request. Two fresh agents read the note, the register's entries and the front page's row again. For each fault they found, a second agent tried to show it was no fault. Those that stood are corrected above, each with a dated note beside the words it corrects, but for the front page's sentence on the model and the faults in two issues, which the last item names. I checked each against the tries, the tools and the history before I wrote a line.

- **Input tokens.** "Nearly all the box's files" was checked by no reader and printed by no script, and cannot be taken as true at `max`.
- **The model.** "Not known" was too strong, and "The tool cannot see that" was incomplete. The raw streams, outside the repository, name one model identifier. `effort.py models` counts them, and prints no identifier.
- **The `AM` drills.** The fixed pair's mean there is the quarter itself, one try from "cannot tell". "Lost" was rule 4's word. "Five of the lost tries" is of the fixed pair alone.
- **One arm twice on the `AP` drills** was given as a check, and tested almost nothing.
- **The twelve `AM1` lines.** "Would fail a mended check too" was wider than what was run, here and in the second review's list.
- **"18 sorted lines"** still stood under "What was not done". The digest records 12.
- **The rise of the gain with effort** was written as given, here and in the second review's list.
- **`AG5`.** "Nobody has read why" is replaced by what the passes and the reports show.
- **The second review's own account:** "found none wrong", rule 5's answer "had gone", the size table's column, and the quote of "18 lines".
- **Smaller ones:** three cells that said "no difference"; which columns "41 and 2" are; where 0.13 comes from; the heading "A question left unanswered"; which time "under a minute" meant; that every score here is held out.
- **Pointers:** 65 beside the first review's "64 at most"; "The first group" beside "Every record names one model"; the register's comments on one kind of drill and on the model.
- **Not mended here:** the front page's sentence on the model, and issues #32 and #33, which still say what the note took back. They are left to the maintainer.
