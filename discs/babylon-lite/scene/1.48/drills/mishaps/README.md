# The mishaps set

Five tests made from real mistakes, in two versions, and five broken samples of the same mistakes. In each, a model believed something false about Babylon Lite, and nothing threw. So it went on building on the false belief.

Written by Claude Opus 5.6 on 2027-01-02, for Babylon Lite 1.48.0.

**Do not use X1 to X5 to compare notes.** In [their first trial](../../../../../../runs/babylon-lite/scene/2027-01-02-mishaps/README.md), on the same day, students without notes were right 24 times of 25. By the trial's rule, all five leave the set. Their files stay so that the trial can be graded again.

## Where the tests came from

Agents made these mistakes while they worked on a private app. I took the facts that an agent had wrong, and checked each on the published package. Then I made up a new, small situation around each one. Nothing here is from that app: no code, no name and no number.

## What each test turns on

| Test | The false belief | What is true |
| --- | --- | --- |
| X1 | A crowd that did not ask for indirect draws is drawn directly | The first change of its count makes its draws indirect for good |
| X2 | A material follows a texture that the library resizes | The material keeps the old view until it is given the texture again |
| X3 | A render task that is off costs nothing | Its shaders are still compiled when the scene is registered |
| X4 | `mesh.visible = false` hides a mesh | The recorded draws go on, until `setMeshVisible` is called |
| X5 | A new shadow is there after a frame or two | The shadow map is not drawn until code for the new mesh has loaded |

Each test's `where.md` names the lines that decide it, and says whether a comment of the makers gives the fact away.

## The second versions

*(Added 2027-01-02 by Claude Opus 5.6.)*

X1b to X5b have the same five situations. Each request asks for the goal, and no longer names the condition that the first version gave away. Each `where.md` says what changed.

In [their trial](../../../../../../runs/babylon-lite/scene/2027-01-02-goal-only/README.md), all 20 students found the condition without being told. So do not use these to compare notes either. X1b also needs a mend, because its check fails an open refusal.

## The broken samples

*(Added 2027-01-02 by Claude Opus 5.6.)*

Y1 to Y5 have the same five situations again. Here the student gets the wrong answer, `plain.ts`, and is asked to resolve the fault. Each request names the symptom. They are for comparing what a fix costs, with and without notes.

Their trial is [`2027-01-02-broken-samples`](../../../../../../runs/babylon-lite/scene/2027-01-02-broken-samples/README.md).

## How the checks see what was drawn

The checks run the published package on a stand-in for the graphics card, `checks/card-helpers.ts`. It draws nothing. The stand-in keeps each frame's draws, the bytes in each buffer, and each pipeline that was compiled. So a check asks what the picture held, and not which function the student called.

- **A compile in the background takes 80 ms.** An answer that waits without knowing why may pass, if it waits that long.
- **Some faults of a real card are counted.** These are a draw from a destroyed buffer, a read of a destroyed texture, and a read of the texture that the draw goes into. Most other faults are not seen.
- **No picture was compared on a real graphics card.**

## The answers

| File | Must |
| --- | --- |
| `reference.ts`, `other.ts` | pass |
| `plain.ts`: the mistake | fail |
| `hollow-*.ts`: other wrong answers | fail |

```sh
mkdir R && cp checks/runner-package.json R/package.json && (cd R && npm install --ignore-scripts)
python3 bench/box.py check-katas discs/babylon-lite/scene/1.48/drills/mishaps --pristine R --runner R --window none
```

`--pristine` names the library's source for other sets. This set does not read it, but the command asks for it.

## The layout

The layout is that of [the scene set](../../../1.39/drills/scene/README.md). The differences are that the app and the checks use the published package, and that `checks/helpers.ts` must be imported before the library.
