# X2b: security monitors

**The behaviour, the mistake and the source lines** are those of [X2](../X2/where.md).

**What is different from X2.** The request no longer says that people resize the window, or that the first frame after that counts. It still says that the texture has as many pixels as the canvas, and that the page is open all day in an ordinary window.

The check resizes the window and looks at the second frame after it. So an answer that is one frame late passes here.

**The answers.** The answers are those of X2. `hollow-later.ts` is left out, because it is right here.
