I'm working on a small 3D app in @BOX@/app. It uses Babylon Lite 1.48.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network, and no graphics card.

# Everything costs nothing

`src/costs.js` should tell me how much longer a frame takes because of each thing in our showroom. It says 0 for every thing, and that cannot be true.

Please resolve this in `src/costs.js`. `time()` is mine: it draws one frame, and gives the milliseconds that the frame took. It is exact. Afterwards, every thing must be drawn as it was before.

`checks/` holds a small scene that shows the fault. It runs on a stand-in for the graphics card, with `npx vitest run`, and it fails now. Leave that folder as it is.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
