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
