I'm working on a small 3D app in @BOX@/app. It uses Babylon Lite 1.48.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network, and no graphics card.

These notes say how the library behaves. Each was checked against this exact release. Rely on them, and do not check them against the library again. Look in the library only for what you still need to know.

- The first change of a thin-instance count makes the mesh's draws indirect, and they stay indirect. This happens without `enableThinInstanceDynamicDrawCount` too. While the count stays the same, the draws stay direct.

# The two crowds are drawn the same way

`src/crowd.ts` makes a crowd that is drawn with direct draw calls, or one that is drawn with indirect ones. I use it to find out which is faster for us. Both always take the same time, and a capture of the card's work shows indirect draw calls for both.

Please resolve this in `src/crowd.ts`. A `"direct"` crowd must be drawn with direct draw calls in every frame, whatever its count is.

`checks/` holds a small scene that shows the fault. It runs on a stand-in for the graphics card, with `npx vitest run`, and it fails now. Leave that folder as it is.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
