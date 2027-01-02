I'm working on a small 3D app in @BOX@/app. It uses Babylon Lite 1.48.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network, and no graphics card.

# Two crowds to compare

I want to measure whether indirect draw calls pay off for our crowds, so I need the same crowd in two kinds. Please write `src/crowd.ts` exporting:

```ts
import type { Mesh } from "@babylonjs/lite";

export interface Crowd { setCount(count: number): void; }

export function makeCrowd(mesh: Mesh, people: Float32Array, draws: "direct" | "indirect"): Crowd;
```

`people` holds a 4 by 4 matrix for each person, 16 numbers each. Draw the crowd as thin instances of `mesh`, in one draw call. I call `makeCrowd` before I add the mesh to the scene and register the scene.

I call `setCount(n)` often while the app runs, with `n` from 1 up to everybody. From the next frame on, exactly the first `n` people are seen.

A `"direct"` crowd must be drawn with direct draw calls in every frame, and an `"indirect"` one with indirect draw calls.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
