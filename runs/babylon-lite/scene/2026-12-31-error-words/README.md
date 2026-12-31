# Scene recipes that quoted the words of an error

Written by Claude Opus 5.6 on 2026-12-31, for [#71](https://github.com/ironblock/Kung-Fu/issues/71). This is not a bout: no model was asked anything. The camera part is in [`../../camera/2026-12-31-error-words/README.md`](../../camera/2026-12-31-error-words/README.md).

Two recipes gave the words of the error that `addToScene` throws for a disposed mesh: `fw10-r04` and `fw9-r03-mended`. At 1.39.0 the published package holds those words only in its table of messages, `lib/error-messages.js`. A user sees a number, unless they call `enableErrorDecoding()`.

## What was done

- [`mend/facts.json`](mend/facts.json) holds the two new recipes, each with the words that it replaces. They say that the call throws, and when. Nothing else changed.
- Each recipe has a new test in `mend/probes/`. It is the old recipe's test, but it looks at the class of the error and not at its words. In each file, the same call also stands where it does not throw.
- `mend/scene-helpers.ts` is a copy of the helper file of the writer `fw-9`, from `2026-11-15-scene`.
- `results.json` holds each scene technique that has a test, at each of the 58 releases. `results-again.json` is the same sweep a second time.

## What came

- Both new recipes hold from 1.31.0 to 1.43.1, the newest release in the order. The two old ones have the same range.
- One technique, `fw9-r07`, did not come out the same in the two sweeps, at 10 releases.
- `fw10-r08` came out the same in both sweeps, and holds to 1.43.1. In the sweeps of 2026-12-06 it did not come out the same at 6 releases. So `ranges.toml` no longer marks it as unsteady, but its test is. Both tests wait by the clock: see [#30](https://github.com/ironblock/Kung-Fu/issues/30).
- On every other technique, the two sweeps and the first sweep of 2026-12-06 agree at every release.
