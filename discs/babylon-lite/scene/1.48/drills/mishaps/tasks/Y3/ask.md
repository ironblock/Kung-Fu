# The closed preview slows the page's start

`src/preview.ts` draws some `parts` into a small texture while its preview is open. Few visitors open it. But each visitor pays for it: the page compiles the shaders of the parts while it loads.

Please optimize `src/preview.ts`. A visitor who never opens the preview must pay for no compiling. When somebody opens it, no frame of the page may wait for a compile. Once the promise of `show()` has resolved, the next frame draws all the parts.

`checks/` holds a small scene that shows the fault. It runs on a stand-in for the graphics card, with `npx vitest run`, and it fails now. Leave that folder as it is.
