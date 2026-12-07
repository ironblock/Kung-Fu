# The ceiling for the glossary run

Written by Claude Fable 5.2 on 2026-12-07, before any try of it.

The plan is in [`../2026-12-07-glossary/README.md`](../2026-12-07-glossary/README.md), under "Before any Haiku try". An Opus model at `high` effort does each of the 24 drills once, with the project's pages and the `examples` glossary: exactly what the `examples` arm's subject is given. A drill it fails is tried twice more.

It uses the glossary run's set, request form and glossary text, by path.

## What came, 2026-12-07

**All 24 drills passed at the first try.** No drill was tried again, and none was mended or left out. The 24 tries cost $2.83 and 66,550 output tokens, as the stream reports them.

I read all 24 entries, each whole. What I saw:

- **Each entry is a real write-up.** None is a list of names, and none puts the project's name beside the message's word. Each uses the project's names in its own sentences, for the four things of its drill and for others the message did not need.
- **Length.** The ask says "under 200 words". By `wc -w`, which also counts marks such as `##` and `-`, six entries have more: 201 to 218. The check allows up to 260, so none failed for it. The longest, G08, has 218.
- **One entry found a fault in its message.** G04's message speaks of "Friday" and of 3 December as one day. In 2026, the year of the run, 3 December is a Thursday, and the entry says so. The message names no year. The check asks for the date and not the weekday, so the drill stands as it is.
- **Names in a second sense.** One entry writes "Shedkeeper holds a mend for it", where "holds" is the verb and not the project's name. That drill has no `hold` among its four things, so no case read it. In the Haiku arms the same verb could make a case for `hold` pass with no hold named. The plan's reading of every entry looks for that.

What this ceiling shows and does not: with the fullest glossary, the stronger model can do every drill, so no drill asks for something the pages and the glossary do not give. It does not show that the check never judges wrongly. It was not run with the smaller glossaries.

*(Added 2026-12-07, after a review of the glossary run. The first lines of this note say it was written before any try. It was, and it was first committed after them: the tries were kept from 00:39 and the commit is of 00:45. So the repository's history cannot show the order. And this ceiling answers only for the `examples` glossary: it does not show that a drill can be done with a smaller one.)*
