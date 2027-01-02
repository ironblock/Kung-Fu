# The two crowds are drawn the same way

`src/crowd.ts` makes a crowd that is drawn with direct draw calls, or one that is drawn with indirect ones. I use it to find out which is faster for us. Both always take the same time, and a capture of the card's work shows indirect draw calls for both.

Please resolve this in `src/crowd.ts`. A `"direct"` crowd must be drawn with direct draw calls in every frame, whatever its count is.

`checks/` holds a small scene that shows the fault. It runs on a stand-in for the graphics card, with `npx vitest run`, and it fails now. Leave that folder as it is.
