I'm working on a small 3D app in @BOX@/app. It uses Babylon Lite 1.48.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network, and no graphics card.

# The monitors stop after a resize

`src/feed.ts` puts a live picture of some `subjects` on the monitors in our guard room. It works until somebody resizes the window. From then on, no monitor shows the live picture.

Please resolve this in `src/feed.ts`. Every monitor must show the live picture in every frame, including the first one after a resize. The picture always has as many pixels as the canvas. I call `resizeEngine(engine)` when the window changes.

`checks/` holds a small scene that shows the fault. It runs on a stand-in for the graphics card, with `npx vitest run`, and it fails now. Leave that folder as it is.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
