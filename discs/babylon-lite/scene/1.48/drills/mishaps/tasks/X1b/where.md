# X1b: are indirect draws faster for our crowds?

**The behaviour, the mistake and the source lines** are those of [X1](../X1/where.md).

**What is different from X1.** The request no longer says that a direct crowd must be drawn directly in every frame. It asks which kind is faster, for a crowd whose size changes. A measurement whose two sides are both indirect gives the wrong number for `"direct"`, and the check looks at that number.

**The answers.** `reference.ts` and `plain.ts` are new, because the function is another one.
