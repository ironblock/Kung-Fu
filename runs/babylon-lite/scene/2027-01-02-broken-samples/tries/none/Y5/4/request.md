I'm working on a small 3D app in @BOX@/app. It uses Babylon Lite 1.48.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network, and no graphics card.

# A product without its shadow

`src/booth.ts` photographs products one after another on the same set. In the picture that I save when `photograph` resolves, the new product has no shadow. The set has its own.

Please resolve this in `src/booth.ts`. When the promise resolves, the last frame must show the product together with its shadow. Earlier products stay on the set. The page has no render loop, and the camera and the sun must stay as they are.

`checks/` holds a small scene that shows the fault. It runs on a stand-in for the graphics card, with `npx vitest run`, and it fails now. Leave that folder as it is.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
