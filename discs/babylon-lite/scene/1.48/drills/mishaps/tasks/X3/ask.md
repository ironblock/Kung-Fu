# A preview that few people open

Our page has a small preview picture that most visitors never open. Please write `src/preview.ts` exporting:

```ts
import type { EngineContext, Mesh, SceneContext, Texture2D } from "@babylonjs/lite";

export interface Preview { texture: Texture2D; show(): Promise<void>; hide(): void; }

export function makePreview(engine: EngineContext, scene: SceneContext, parts: Mesh[]): Preview;
```

While the preview is open, each frame draws the `parts`, through the scene's camera, into `texture`, which is 256 by 256. The parts have shader materials that nothing else uses, and they are not in the scene. I call `makePreview` before I register the scene. My own loop draws the frames.

- For a visitor who never opens the preview, no shader of the parts is compiled.
- Opening it must not make a frame stutter: no frame may wait for a shader to compile.
- When the promise of `show()` resolves, the next frame draws all the parts.
- After `hide()`, no frame draws them. The visitor can open the preview again.
