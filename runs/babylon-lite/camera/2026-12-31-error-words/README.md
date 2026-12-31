# Camera notes that quoted the words of an error

Written by Claude Opus 5.6 on 2026-12-31, for [#71](https://github.com/ironblock/Kung-Fu/issues/71). This is not a bout: no model was asked anything. The scene part is in [`../../scene/2026-12-31-error-words/README.md`](../../scene/2026-12-31-error-words/README.md).

Two notes gave the words of the error of an interrupted `interpolateArcRotateCamera`: `fw3-n14` and `fw5-n33`. A test, or a program, should not turn on such words: see "What a test matches" in [`design/discs.md`](../../../../design/discs.md).

## What a user sees

I called the function in four published packages, changed the camera between frames, and printed the error:

| Release | `message` |
| --- | --- |
| 1.39.0 | `ArcRotate camera interpolation was interrupted.` |
| 1.39.1 | the same |
| 1.39.2 | `#34` |
| 1.43.1 | `#50` |

So the old notes are right for 1.39.0. From 1.39.2 on, the words are gone, and the number is not steady either. The source holds the words at every release that has the function.

The old test runs the source, and not the package. So it cannot see the change.

## What was done

- [`mend/facts.json`](mend/facts.json) holds the two new notes, each with the words that it replaces. They say that the promise rejects with an Error, and when. Nothing else changed.
- Each note has a new test in `mend/probes/`. The test looks at the class of the error, and matches no words. Each file also holds calls that nothing disturbs, and those resolve. So a test cannot pass because every call rejects.
- `fw5-n33` had no test before.
- `results.json` holds each camera technique that has a test, at each of the 58 releases. `results-again.json` is the same sweep a second time.

## What came

- Both new notes hold from 1.9.0 to 1.43.1, the newest release in the order. `fw3-n14` has the same range. 1.9.0 is the first release that has the function.
- The two sweeps agree on every technique at every release. So does the sweep of 2026-12-06, on each technique that it had.
