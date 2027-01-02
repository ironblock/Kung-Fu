# Security monitors

Our guard room has monitors that show a live picture. Please write `src/feed.ts` exporting:

```ts
import type { EngineContext, Mesh, SceneContext } from "@babylonjs/lite";

export interface Feed { showOn(screen: Mesh): void; }

export function makeFeed(engine: EngineContext, scene: SceneContext, subjects: Mesh[]): Feed;
```

Each frame, before the scene is drawn, draw the `subjects` and nothing else into a texture, through the scene's camera. I add the subjects and the screens to the scene myself. The texture always has as many pixels as the canvas, so the picture stays sharp when somebody walks up to a monitor.

`showOn` puts the live picture on a screen, whose `ShaderMaterial` has a sampler called `feed`. Each screen has its own material. I call `makeFeed` and a few `showOn` before I register the scene, and hang more screens while the app runs. The page is open all day, in an ordinary browser window.
