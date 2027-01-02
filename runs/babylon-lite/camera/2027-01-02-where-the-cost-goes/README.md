# Where does the cost of an attempt go?

Written by Claude Opus 5.6 on 2027-01-02. No model was run for this. It takes the saved streams of two trials apart: [`2026-12-31-cost-trial`](../2026-12-31-cost-trial/README.md), 140 attempts, and [`2027-01-01-rely-on-notes`](../2027-01-01-rely-on-notes/README.md), 84.

**This describes, and tests nothing.** I chose the sorts below after I had read many of the calls. No rule was fixed first.

## What came

**The fact that a note gives is about a tenth of the price.** Most of the hunt is for other things: how a function is declared, what its types hold, and which file to open.

The table is for Haiku. A share is of the mean price of one attempt, which the two trials' READMEs define. The stance `list` is left out.

| What the request was for | No notes, 84 attempts | The needed notes, 56 | Told to rely on them, 28 |
| --- | --- | --- | --- |
| looking up types and signatures | 31% | 29% | 22% |
| looking where the note's fact is | 10% | 11% | 8% |
| finding a file or a name in the library | 9% | 9% | 11% |
| reading other library source | 7% | 6% | 6% |
| the request itself, read again each time | 14% | 13% | 17% |
| writing a test or a probe | 11% | 10% | 11% |
| writing the answer | 9% | 10% | 12% |
| running tests, types or code | 4% | 7% | 5% |
| the app's files and the notes | 2% | 2% | 6% |
| the last message | 2% | 2% | 3% |
| **price** | 229,362 | 234,584 | 175,782 |

- **Reasoning is over a third of the price:** 36% with no notes, 42% with notes, and 35% when told to rely on them. For Opus it is 15%. It is counted inside the rows above.
- **Time follows reasoning.** 54% of the time of an attempt without notes went to reasoning. Running the tools took under a tenth.
- **Every attempt without notes opened the file that holds the fact,** 84 of 84, before it wrote its answer. So did all 56 with notes. Of those told to rely on them, 21 of 28 did.

## What this says of the notes

- **A note that gives one fact can save about a tenth, if the student trusts it.** The rest of the hunt stays.
- **Two thirds of what `rely` saved was in types and signatures,** and not in the file with the fact: about 34,000 of 51,000. This sets the 28 attempts of `rely` beside the 28 with no notes in the same trial. The notes say nothing of types. So the two added sentences seem to have cut looking in general. This trial cannot show that, as its README says.
- **P1 and I1 are close to a pure test.** They ask a question, and the note holds the answer. Students told to rely on it still looked in the library 2.5 and 3.5 times. In each of the four attempts they opened the file that the note describes.

## Did a student answer from memory?

Each task was built to catch an answer from memory of Babylon.js, the older library. None of the 23 failures in the two trials is of that kind. Here the students looked first. So in this setting a wrong memory shows up as the cost of looking, and not as a wrong answer.

## How it is worked out

`where.py extract` ran where the streams are. It keeps numbers, times and the names of tools, and no text. `where.py read` does the rest, from `cost-trial.jsonl`, `rely-trial.jsonl` and each attempt's `calls.json`.

- **A request's share** is the price of what the model wrote in it, and the price of what it added to every later request. The shares of an attempt add up to the price in its record, to within 0.02%.
- **The kind of a request** comes from its calls, by patterns on their words, in a fixed order. A request with two kinds of calls goes to the first kind that fits.
- **Reasoning** is split over the requests by the running estimates in the stream. By the median, they add up to the true count. In single attempts they can be off.

## What it cannot tell

- **Why a student looked.** It counts what was done. Reasoning came with no text from Haiku.
- **What reasoning was about.** It is counted with the call that came after it. It may have been about what had just come back.
- **The sorts are rough.** I read 45 calls, drawn at random, beside their sorts. Two were sorted wrongly, and some commands do several things at once.
- Anything beyond one library, one area and these 14 tasks.
