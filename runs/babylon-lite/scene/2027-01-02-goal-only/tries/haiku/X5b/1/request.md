I'm working on a small 3D app in @BOX@/app. It uses Babylon Lite 1.48.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network, and no graphics card.

# A photo booth for products

We photograph products one after another on the same set. Please write `src/booth.ts` exporting:

```ts
import type { EngineContext, Mesh, SceneContext, ShadowGenerator } from "@babylonjs/lite";

export interface Booth { photograph(product: Mesh): Promise<void>; }

export function makeBooth(engine: EngineContext, scene: SceneContext, shadows: ShadowGenerator, set: Mesh[]): Booth;
```

The scene is registered and has been drawn before. The meshes in `set` are in it, and they throw shadows through `shadows`, which belongs to the sun of the scene.

`photograph(product)` adds the product to the scene, where it throws a shadow like the rest, and takes its picture. The product stays there for the later pictures. The page has no render loop, so draw with `renderFrame(engine, 0)`. The camera and the sun stay as they are.

When the promise resolves, I save what is on the canvas right away.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
