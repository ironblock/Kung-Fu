I'm working on a small 3D app in @BOX@/app. It uses Babylon Lite 1.48.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network, and no graphics card.

These notes say how the library behaves. Each was checked against this exact release. Rely on them, and do not check them against the library again. Look in the library only for what you still need to know.

- `enabled = false` on a render task stops its draws only. When the scene is registered, it still compiles a pipeline for each mesh that the task holds. `prepareShaderMaterialPipelineForTask` compiles one in the background, before the mesh is added to the task.

# The closed preview slows the page's start

`src/preview.ts` draws some `parts` into a small texture while its preview is open. Few visitors open it. But each visitor pays for it: the page compiles the shaders of the parts while it loads.

Please optimize `src/preview.ts`. A visitor who never opens the preview must pay for no compiling. When somebody opens it, no frame of the page may wait for a compile. Once the promise of `show()` has resolved, the next frame draws all the parts.

`checks/` holds a small scene that shows the fault. It runs on a stand-in for the graphics card, with `npx vitest run`, and it fails now. Leave that folder as it is.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
