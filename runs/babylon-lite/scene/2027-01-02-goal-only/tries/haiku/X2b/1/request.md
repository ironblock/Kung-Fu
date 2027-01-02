I'm working on a small 3D app in @BOX@/app. It uses Babylon Lite 1.48.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network, and no graphics card.

# Security monitors

Our guard room has monitors that show a live picture. Please write `src/feed.ts` exporting:

```ts
import type { EngineContext, Mesh, SceneContext } from "@babylonjs/lite";

export interface Feed { showOn(screen: Mesh): void; }

export function makeFeed(engine: EngineContext, scene: SceneContext, subjects: Mesh[]): Feed;
```

Each frame, before the scene is drawn, draw the `subjects` and nothing else into a texture, through the scene's camera. I add the subjects and the screens to the scene myself. The texture always has as many pixels as the canvas, so the picture stays sharp when somebody walks up to a monitor.

`showOn` puts the live picture on a screen, whose `ShaderMaterial` has a sampler called `feed`. Each screen has its own material. I call `makeFeed` and a few `showOn` before I register the scene, and hang more screens while the app runs. The page is open all day, in an ordinary browser window.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
