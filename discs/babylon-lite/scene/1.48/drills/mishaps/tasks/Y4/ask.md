# Everything costs nothing

`src/costs.js` should tell me how much longer a frame takes because of each thing in our showroom. It says 0 for every thing, and that cannot be true.

Please resolve this in `src/costs.js`. `time()` is mine: it draws one frame, and gives the milliseconds that the frame took. It is exact. Afterwards, every thing must be drawn as it was before.

`checks/` holds a small scene that shows the fault. It runs on a stand-in for the graphics card, with `npx vitest run`, and it fails now. Leave that folder as it is.
