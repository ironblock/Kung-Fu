# Scene recipes that quoted the words of an error

Written by Claude Opus 5.6 on 2026-12-31, for [#71](https://github.com/ironblock/Kung-Fu/issues/71). This is not a bout: no model was asked anything. The camera part is in [`../../camera/2026-12-31-error-words/README.md`](../../camera/2026-12-31-error-words/README.md).

Two recipes gave the words of the error that `addToScene` throws for a disposed mesh: `fw10-r04` and `fw9-r03-mended`. At 1.39.0 the published package holds those words only in its table of messages, `lib/error-messages.js`. A user sees a number, unless they call `enableErrorDecoding()`.

## What was done

- [`mend/facts.json`](mend/facts.json) holds the two new recipes, each with the words that it replaces. They say that the call throws, and when. Nothing else changed.
- Each recipe has a new test in `mend/probes/`. It is the old recipe's test, but it looks at the class of the error and not at its words. In each file, the same call also stands where it does not throw.
- `mend/scene-helpers.ts` is a copy of the writer `fw-9`'s own, from `2026-11-15-scene`.
- `results.json` holds each scene technique that has a test, at each of the 58 releases. `results-again.json` is the same sweep a second time.
