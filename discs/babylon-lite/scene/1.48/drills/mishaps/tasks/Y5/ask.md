# A product without its shadow

`src/booth.ts` photographs products one after another on the same set. In the picture that I save when `photograph` resolves, the new product has no shadow. The set has its own.

Please resolve this in `src/booth.ts`. When the promise resolves, the last frame must show the product together with its shadow. Earlier products stay on the set. The page has no render loop, and the camera and the sun must stay as they are.

`checks/` holds a small scene that shows the fault. It runs on a stand-in for the graphics card, with `npx vitest run`, and it fails now. Leave that folder as it is.
