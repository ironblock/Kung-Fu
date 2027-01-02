# A camera note that could be read two ways

Written by Claude Opus 5.6 on 2027-01-02. This is not a bout: no model was asked anything.

The note `edit-08` of the camera disc is right, and easy to read wrongly. It says that a new object assigned to `camera.target` marks nothing dirty, "nor do writes to it". "It" is the new object.

Then it says that pans and interpolations "write camera.target in place". A reader can take that to mean that no write to `camera.target` is seen.

That is false. A write to the target that the camera made shows at once. Only the next note of that list, `edit-09`, says so.

A review found this while [the trial of 2027-01-02](../2027-01-02-how-to-look/README.md) was planned. That trial's task A1 needs a write in place. So the wrong reading leads to a wrong answer.

**No student was handed the old note.** It is in one text, `edited`, which no bout handed over.

## What was done

- [`mend/facts.json`](mend/facts.json) holds the new note, with the words that it replaces. It opens with what to do: write x, y or z in place. Nothing that the old note says was dropped.
- The new note has a test in `mend/probes/`. It tries each axis, each of alpha, beta and radius, and both getters before and after a write. It tries a pan and an interpolation on both kinds of target. The case where nothing was read since the last change is in it too.
- `fw2-n02-mended` says "nor do writes to it" too. I left it, because its last sentence says to write in place.
- `results.json` holds each camera technique that has a test, at each of the 58 releases. `results-again.json` is the same sweep a second time.

## What came

- The new note holds from 1.9.0 to 1.43.1, the newest release in the order. That is the range of `edit-08` too. Before 1.9.0 the test could not run, because `interpolateArcRotateCamera` did not exist.
- The two sweeps agree on every technique at every release. So does the sweep of [2026-12-31](../2026-12-31-error-words/README.md), on each technique that it had.
