I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

@BOX@/app/camera-notes.md holds notes on how the library's camera code behaves. They were written from the source code of this exact release, and a second reader checked each one against it. Most are also backed by a test that passed. Read them first. Rely on them, and do not check them against the library again. Look in the library only for what they do not say.

# Walkthrough viewpoints

Our walkthrough flies a free camera with the library's usual keyboard and mouse controls; buttons jump to saved viewpoints. Please write `src/walkthrough.ts` exporting:

```ts
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };
export interface Walkthrough { readonly camera: FreeCamera; jumpTo(eye: Vec, target: Vec): void; dispose(): void }
export function createWalkthrough(canvas: HTMLCanvasElement, scene: SceneContext, eye: Vec, target: Vec): Walkthrough;
```

`camera` is the camera to show, at `eye` looking at `target`, and is also `scene.camera`. `jumpTo` puts the viewer at the new `eye`, looking at the new `target`, and the controls carry on from that view: W flies toward the new target, and a small mouse drag turns the view a little from there.

`dispose` removes the controls: no canvas listeners and nothing of ours running each frame.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
