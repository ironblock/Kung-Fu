# New versions of AM1, AP2, AP3, AP4 and AP5

Made on 2026-12-14 by Claude Opus 5.5, for issues #28 and #32, with the maintainer's choice of each mend.

Each new version is a new kata, with its own id: `AM1b`, `AP2b`, `AP3b`, `AP4b` and `AP5b`. The old katas stay as they were, so that every score on them stays theirs and can be graded again. A new bout names its katas in its `run.json`, under `tasks`, and takes the new version of each of these five. A bout with no `tasks` gets every kata of the set, old and new.

`python3 bench/box.py check-katas` on a copy of the set that held only the five new katas ended with `window: stub; all as they must be`. No sifu has passed them yet. Each needs a sifu bout before a score on it counts.

Word counts are `wc -w` of the whole `ask.md`.

## AM1b

**Why.** The ask of AM1 says: "On the next frame, however short, it shows `from` alone." The check wants the share of `to` to count from the call. So after a first frame of 50 ms it wants a share of 1/16, not `from` alone.

An answer that holds the whole first frame at `from` fails three of the six cases. No stance of `runs/babylon-lite/animation/2026-12-06-effort-haiku` passed an attempt of AM1, and its sifu failed AM1 three times this way.

**Ask.** That sentence, and the two after it, now say that the share counts from the call. 150 words before, 149 after.
- Before: "On the next frame, however short, it shows `from` alone. After `durationMs` it shows `to` alone, and stays so. In between, the share of `to` grows linearly with time, and the shares always add up to the whole."
- After: "The share of `to` grows linearly with time from 0 at the call: a first frame of no length shows `from` alone. From `durationMs` on it shows `to` alone. The shares always add up to the whole."

**Check.** The same as AM1's. Only the name of the kata in it changed.

## AP2b, AP3b and AP5b

**Why.** Readers of the effort ladder's passes found answers that keep their own clock in a task and write the property themselves. Most passes of AP3 and AP5 do so, and most passes of AP2 without notes. They never play a clip of the library.

The asks did not ask for clips, so those answers were fair, but the katas did not test the library.

**Ask.** One sentence added after "using `@babylonjs/lite` (`AnimationManager` is its type).": "Use the library's animation clips, and no clock of your own." AP2b is 144 words, AP3b 160 and AP5b 155. AP3b and AP5b are over the writers' bound of 150, as AG6 and AG7 are.

**Check.** One new case each. It starts the kata's motion, steps the manager 100 ms, and pauses every group on the manager. Over six more steps of 100 ms the property must not move.

The case also wants at least one group on the manager.

**Hollow answers added.** Each is a student's answer that passed the old kata, copied as it was. Each fails the new case and passes every other case.
- `AP2b/hollow-own-clock.ts`, from `names-low/AP2/1`.
- `AP3b/hollow-own-clock.ts`, from `merged-low/AP3/1`.
- `AP5b/hollow-own-clock.ts`, from `merged-low/AP5/1`.

## AP4b

**Why.** Eleven of the twelve passes of AP4 in the effort ladder read a member whose name starts with `_`. Most read the private `_propertyMixer`. Such an answer works on 1.39.0 and may break on any release.

**Ask.** One sentence added after "using `@babylonjs/lite` (`AnimationManager` is its type).": "Use only its public API: read no member whose name starts with `_`." 140 words before, 153 after.

**Check.** One new case. It reads the answer's source with its comments taken out. The source must name no member that starts with `_`: neither `x._name` nor a string such as `"_name"`.

**Hollow answer added.** `AP4b/hollow-private.ts`, a student's answer from `merged-max/AP4/3`, copied as it was. It reads `_propertyMixer`, fails the new case, and passes every other case.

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
