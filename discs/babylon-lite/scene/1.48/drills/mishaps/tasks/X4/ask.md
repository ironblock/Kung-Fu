# What each thing costs

Our showroom is too slow on some machines, and I want to know which things cost the most to draw. Please write `src/costs.ts` exporting:

```ts
import type { EngineContext, Mesh, SceneContext } from "@babylonjs/lite";

export function costOfEach(
    engine: EngineContext, scene: SceneContext, things: Mesh[], time: () => Promise<number>,
): Promise<Map<string, number>>;
```

`time()` is mine. It draws one frame of the scene, and gives the milliseconds that the frame took. My timer is exact, so one call is enough for each measurement.

The `things` are in the scene, and the scene is registered and has been drawn before. Nothing else draws frames while you measure. For each thing, find how much longer a frame takes because that thing is drawn, with all the others drawn too. Return that for each thing under its `name`.

Afterwards the showroom goes on running. Every thing must be drawn as it was before.
