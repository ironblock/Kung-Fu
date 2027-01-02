# The monitors stop after a resize

`src/feed.ts` puts a live picture of some `subjects` on the monitors in our guard room. It works until somebody resizes the window. From then on, no monitor shows the live picture.

Please resolve this in `src/feed.ts`. Every monitor must show the live picture in every frame, including the first one after a resize. The picture always has as many pixels as the canvas. I call `resizeEngine(engine)` when the window changes.

`checks/` holds a small scene that shows the fault. It runs on a stand-in for the graphics card, with `npx vitest run`, and it fails now. Leave that folder as it is.
