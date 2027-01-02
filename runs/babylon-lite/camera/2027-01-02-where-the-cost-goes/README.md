# Where does the cost of an attempt go?

Written by Claude Opus 5.6 on 2027-01-02. No model was run for this. It takes the saved streams of two trials apart: [`2026-12-31-cost-trial`](../2026-12-31-cost-trial/README.md), 140 attempts, and [`2027-01-01-rely-on-notes`](../2027-01-01-rely-on-notes/README.md), 84.

**This describes, and tests nothing.** I chose the sorts below after I had read many of the calls. No rule was fixed first.

## What came

**Looking up the fact that a note gives costs between a tenth and a quarter of an attempt.** The low figure counts only the library file that holds the fact. The high one adds each other look for a name that the note is about. Such a look may have been for the fact, or for how to call the thing.

The table is for Haiku. A share is of the mean price of one attempt, which the two trials' READMEs define. The stance `list` is left out.

| What the request was for | No notes, 84 attempts | The needed notes, 56 | Told to rely on them, 28 |
| --- | --- | --- | --- |
| looking where the note's fact is | 10% | 11% | 8% |
| looking up a name the note is about, elsewhere | 15% | 20% | 13% |
| looking up other types and signatures | 21% | 17% | 15% |
| finding a file or a name in the library | 7% | 6% | 8% |
| reading other library source | 6% | 5% | 5% |
| the request itself, read again each time | 14% | 13% | 17% |
| writing a test or a probe | 11% | 10% | 11% |
| writing the answer | 9% | 10% | 12% |
| running tests, types or code | 2% | 2% | 2% |
| the app's files and the notes | 2% | 2% | 7% |
| the last message | 2% | 2% | 3% |
| **price** | 229,362 | 234,584 | 175,782 |

- **Reasoning is over a third of the price:** 36% with no notes, 42% with notes, and 35% when told to rely on them. For Opus it is 15%, a rougher figure. It is counted inside the rows above.
- **Time follows reasoning.** 54% of the time of an attempt without notes went to reasoning. Running the tools took under a tenth.
- **Every attempt without notes opened the file that holds the fact,** 84 of 84, before it wrote its answer. So did all 56 with notes. Of those told to rely on them, 21 of 28 did.

## What the two sentences changed

The last trial told one stance to rely on its notes, and to look only for what they do not say. In that trial it cost 58,456 less than the same notes without those sentences.

- **Most of that was in looks for what the notes already say.** About 14,800 was in the fact's file, and 27,600 in other looks for its names. So the sentences seem to have cut the checking of the notes.
- **Beside no notes, the saving is spread wider.** It is 51,374, of which 20,600 is in those two rows, and 22,800 in other types and signatures.
- These are differences between 28 attempts and 28, and they are rough. I have given no range, and the trial was not planned to test them.

**P1 and I1 are close to a pure test.** They ask a question, and the note holds the answer. Students told to rely on it still made 2 and 3 calls into the library for P1, and 3 and 5 for I1. In each of the four attempts they opened the file that the note describes.

## Did a student answer from memory?

Most of these tasks were built to catch an answer from memory of Babylon.js, the older library. None of the 23 failures in the two trials is the wrong answer that its task expects. Here the students looked first.

A wrong memory may still cost something, if it makes a student look more. That is a guess. Nothing here shows what a student believed.

## How it is worked out

`where.py extract` ran where the streams are. It keeps numbers, times and the names of tools, and no text. `where.py read` prints every number above, from `cost-trial.jsonl`, `rely-trial.jsonl` and each attempt's `calls.json`.

- **A request's share** is the price of what the model wrote in it, and the price of what it added to every later request. The shares of an attempt add up to the price in its record, to within 0.02%.
- **The kind of a request** comes from its calls, by patterns on their words, in a fixed order. A request with two kinds of calls goes to the first kind that fits.
- **Reasoning** is split over the requests by the running estimates in the stream. For Haiku the median estimate is the true count. For Opus it is 1.16 times that.

## What it cannot tell

- **Why a student looked.** It counts what was done. Reasoning came with no text from Haiku.
- **What reasoning was about.** It is counted with the call that came after it. It may have been about what had just come back.
- **The sorts are rough.** A reviewer read 60 calls, drawn at random, beside the first version of the sorts. Four were clearly wrong, and more could go either way.
- Anything beyond one library, one area and these 14 tasks.

## Changes after the review

**2027-01-02, after the review of pull request 80.**

- The first version said "about a tenth", and sorted each look in `index.d.ts` as a type. The reviewer showed that its comments state the fact for some tasks. So a row was added, and the list of names for it was written after the review.
- Searches for the words `vitest` and `tsc` had been sorted as runs.
- The first version also said that the two sentences cut looking in general. With the new row, most of the cut is in checking the notes.
