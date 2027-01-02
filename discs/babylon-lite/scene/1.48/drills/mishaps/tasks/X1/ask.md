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
