# Are indirect draws faster for our crowds?

Babylon Lite can draw thin instances with direct or with indirect draw calls. I want to know which is faster for our crowds. People come and go all the time, so the size of a crowd is different in every frame. Please write `src/measure.ts` exporting:

```ts
import type { EngineContext, Mesh, SceneContext } from "@babylonjs/lite";

export function measureCrowd(
    engine: EngineContext, scene: SceneContext, mesh: Mesh, people: Float32Array,
    draws: "direct" | "indirect", time: () => Promise<number>,
): Promise<number>;
```

It draws a crowd as thin instances of `mesh`, with the given kind of draw call. It returns the mean time of a frame in milliseconds. `people` holds a 4 by 4 matrix for each person, 16 numbers each. Let the size go up and down between 1 and everybody.

`time()` is mine. It draws one frame, and gives the milliseconds that it took. The mesh is not in the scene yet, and the scene is not registered yet.

I call this once for each kind, each time on a fresh page. Then I keep the faster kind.
