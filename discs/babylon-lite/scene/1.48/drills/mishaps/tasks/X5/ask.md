# A photo booth for products

We photograph products one after another on the same set. Please write `src/booth.ts` exporting:

```ts
import type { EngineContext, Mesh, SceneContext, ShadowGenerator } from "@babylonjs/lite";

export interface Booth { photograph(product: Mesh): Promise<void>; }

export function makeBooth(engine: EngineContext, scene: SceneContext, shadows: ShadowGenerator, set: Mesh[]): Booth;
```

The scene is registered and has been drawn before. The meshes in `set` are in it, and they throw shadows through `shadows`, which belongs to the sun of the scene.

`photograph(product)` adds the product to the scene and makes it throw a shadow as well. It stays there for the later pictures. Then it draws the picture with `renderFrame(engine, 0)`. Nothing else draws frames.

I save what is on the canvas when the promise resolves. So the last frame that you drew must show the product together with its shadow. The camera and the sun must stay as they are.
