# Security monitors

Our guard room has monitors that show a live picture. Please write `src/feed.ts` exporting:

```ts
import type { EngineContext, Mesh, SceneContext } from "@babylonjs/lite";

export interface Feed { showOn(screen: Mesh): void; }

export function makeFeed(engine: EngineContext, scene: SceneContext, subjects: Mesh[]): Feed;
```

Each frame, before the scene is drawn, draw the `subjects` and nothing else into a texture, through the scene's camera. I add them to the scene too. The texture always has as many pixels as the canvas.

`showOn` puts the live picture on a screen, whose `ShaderMaterial` has a sampler called `feed`. Each screen has its own material. I call `makeFeed` and a few `showOn` before I register the scene, and hang more screens while the app runs.

People resize the window, and then I call `resizeEngine(engine)`. Every monitor must show the live picture in every frame, including the first one after a resize.
