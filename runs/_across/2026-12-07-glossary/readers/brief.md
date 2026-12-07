# Reading brief

You are checking a program's verdicts on short written entries. You have Read and Write and nothing else.

Each file `DIR/Gnn.md` holds one drill: a newcomer's message; four things the check looks at; and up to 18 entries, each written by a writer who was asked to write the message up as a log entry in the project's own names. Above each entry are the check's verdicts.

For each of a drill's four things, the check's case PASSES when the entry contains the project's name (plurals and capitals count) and contains none of that thing's three other words. It is a pattern match on words. It cannot tell in which sense a word is used. Your job is to find where that made it judge wrongly.

Read every entry, whole, the passed and the failed. For each entry and each of its four things, decide whether the verdict is one of these. Report only these:

- `wrong-pass`: the case PASSED, but the entry does not really use the project's name for that thing. The name's letters are there for another reason: as a verb ("Shedkeeper holds a record"), in another sense ("a member of staff", "tagged along", "desk drawer" is NOT this: it names the desk), or for a different thing than the one the message spoke of. And nowhere else in the entry is the name used for the thing.
- `wrong-fail`: the case FAILED, but the entry does use the project's name for the thing and uses none of its other words for it. One of the other words is there in another sense, or for something else (for example "package" for a parcel that is not the kit, "counter" for a tally, "user" of the software who is not the member).
- `omitted`: the case FAILED, and the entry names the thing by no noun at all: not the project's name, not the message's word, not another word of the list. For example the entry says "Bea took it in" and never says what Bea is.
- `other-word`: the case FAILED, the entry does not use the name and uses none of the listed words, but calls the thing by some other word (say which).

Do not report a case the check judged rightly. Do not judge whether an entry is good, long, or complete. If you are not sure of a case, report it with `"sure": false`.

Write your answer to the path you are given, as JSON, and nothing else in that file:

    [{"try": "arm/Gnn/k", "thing": "the project name", "kind": "wrong-pass", "sure": true, "quote": "the words of the entry that show it", "why": "one sentence"}]

Then report in a few lines: how many entries you read, how many of each kind you found, and anything about the check that seemed wrong and fits none of the four kinds.
