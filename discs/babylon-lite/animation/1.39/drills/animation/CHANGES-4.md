# New versions of AM1, AP2, AP3, AP4 and AP5

Made on 2026-12-14 by Claude Opus 5.5, for issues #28 and #32, with the maintainer's choice of each mend.

Each new version is a new kata, with its own id: `AM1b`, `AP2b`, `AP3b`, `AP4b` and `AP5b`. The old katas stay as they were, so that every score on them stays theirs and can be graded again.

A bout whose `run.json` names no katas, under `tasks`, takes every kata but the old five. `box.py` leaves out a kata with a newer version. A bout that names an old kata takes it. Every earlier bout of this set names its 24 katas.

`python3 bench/box.py check-katas` on a copy of the set that held only the five new katas ended with `window: stub; all as they must be`. No sifu has passed them yet, and no fresh reader has read the new asks. Each kata needs both before a score on it counts.

Word counts are `wc -w` of the whole `ask.md`.

## AM1b

**Why.** The ask of AM1 says: "On the next frame, however short, it shows `from` alone." The check wants the share of `to` to count from the call. So after a first frame of 50 ms it wants a share of 1/16, not `from` alone.

An answer that holds the whole first frame at `from` can fail up to three of the six cases. No stance of `runs/babylon-lite/animation/2026-12-06-effort-haiku` passed an attempt of AM1, and its sifu failed AM1 three times this way.

**Ask.** That sentence, and the two after it, now say that the share counts from each call. "Smoothly" is gone: a reviewer found that it pulled a reader toward a hand-back that starts from the share where it stood. 150 words before, 150 after.
- Before: "`handOver` should pass the object smoothly from `from` to `to`. On the next frame, however short, it shows `from` alone. After `durationMs` it shows `to` alone, and stays so. In between, the share of `to` grows linearly with time, and the shares always add up to the whole."
- After: "`handOver` should pass the object from `from` to `to`. At each call the share of `to` starts at 0 and grows linearly with time: a first frame of no length shows `from` alone. From `durationMs` on it shows `to` alone. The shares always add up to the whole."

**Check.** The same as AM1's. Only the name of the kata changed, and the name of the first case, which now says "on a first frame of no length".

## AP2b, AP3b and AP5b

**Why.** Readers of the effort ladder's passes found answers that keep their own clock in a task and write the property themselves. Most passes of AP3 and AP5 do so, and most passes of AP2 without notes. They never play a clip of the library.

The asks did not ask for clips, so those answers were fair, but the katas did not test the library.

**Ask.** One sentence added after "using `@babylonjs/lite` (`AnimationManager` is its type).": "Use the library's animation clips, and no clock of your own." AP2b is 144 words, AP3b 160 and AP5b 155. AP3b and AP5b are over the writers' bound of 150, as AG6 and AG7 are.

**Check.** One new case each. It starts the kata's motion, steps the manager 100 ms, and pauses every group on the manager. Over twelve more steps of 100 ms the property must not move.

Those steps cover more than one whole period. So the case sees a clock of its own that only plays a clip again at the top of each period. The case of AP5b uses a period of 0.5 s.

The case also wants at least one group on the manager. A paused group writes nothing, or, with blending on, writes its value at the time it holds. A weight fade still runs while every group is paused, but no new case starts one.

**Hollow answers added.** Each fails the new case and passes every other case.
- `hollow-own-clock.ts` in each: a student's answer that passed the old kata, copied as it was. The one of `AP2b` is from `names-low/AP2/1`, of `AP3b` from `merged-low/AP3/1`, and of `AP5b` from `merged-low/AP5/1`. These answers have no group, and fail where the case counts groups.
- `AP2b/hollow-clock-plus-group.ts`: `AP2b/hollow-own-clock.ts` with one group that moves nothing the check reads. The answer fails where the property must stand still.
- `AP3b/hollow-restart-clock.ts` and `AP5b/hollow-restart-clock.ts`, written by a reviewer: a one-shot clip, played again each period by a clock of its own. They fail where the property must stand still, after the first period.

## AP4b

**Why.** Eleven of the twelve passes of AP4 in the effort ladder read a member whose name starts with `_`. Most read the private `_propertyMixer`. Such an answer works on 1.39.0 and may break on any release.

**Ask.** One sentence added after "using `@babylonjs/lite` (`AnimationManager` is its type).": "Use only its public API, and write no name or string that starts with `_`." 140 words before, 155 after, over the writers' bound of 150.

The rule covers names of the answer's own too. A rule about the library's members alone would need the check to know whose member each name is. The ask says so. A student who writes a field `_owner` of its own is then not failed by a rule it was not told.

**Check.** One new case. It parses the answer with the TypeScript compiler of the runner, so comments are not read. No identifier, string or piece of a template may start with `_`.

That covers `x._name`, `x["_name"]`, `const { _name } = x` and `key.startsWith("_")`.

**Hollow answers added.** Each fails the new case and passes every other case.
- `AP4b/hollow-private.ts`, a student's answer from `merged-max/AP4/3`, copied as it was. It reads each group's `_propertyMixer`.
- `AP4b/hollow-destructure.ts`, written by a reviewer: the same answer, with the private member read by destructuring.

## The effort ladder's answers on the new checks

Every kept attempt at these five katas in `runs/babylon-lite/animation/2026-12-06-effort-haiku` was graded on the new kata, outside that bout. No grade of that bout is changed.

| Kata | Passed the old kata | Pass the new kata |
| --- | --- | --- |
| AM1 | 0 | 0 |
| AP2 | 21 | 13 |
| AP3 | 21 | 0 |
| AP4 | 12 | 1 |
| AP5 | 21 | 1 |

Each answer that passed the old kata and fails the new one fails only the new case. The 13 AP2 answers that still pass each play a clip: the 12 with notes, and `names-max/AP2/2`. Those numbers are not a score of the new katas: the students were not given the new asks.

## Still open

Issue #32 has two more items, and this change does not act on them. One is AG4, whose check lets an answer seek to frame 0 before it plays, on purpose (`CHANGES-1.md`). The other is where an answer file goes.
