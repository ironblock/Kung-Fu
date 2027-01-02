I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These rows say how to look up what this needs. Each `run` is a command to run in @BOX@/app, and `shows` says what kind of thing it prints. Run the ones that you need. Look in the library only for what you still need to know.

```toml
[[row]]
name = "where the free camera's controls take their heading"
run = "grep -nE 'let _(yaw|pitch)|_(yaw|pitch) [-+]?=|target[.]set' node_modules/@babylonjs/lite/lib/camera/free-camera.js node_modules/@babylonjs/lite/lib/camera/free-camera-controls.js"
shows = "each place that sets or reads the heading, and what writes the target"

[[row]]
name = "the calls for a free camera"
run = "grep -nE 'declare function (createFreeCamera|attachFreeControl)[(]' node_modules/@babylonjs/lite/index.d.ts"
shows = "the signatures that make a free camera and give it controls"

[[row]]
name = "the free camera's fields"
run = "sed -n -E '/declare interface (FreeCamera) /,/^[[:space:]]*$/p' node_modules/@babylonjs/lite/index.d.ts"
shows = "the declaration of FreeCamera"
```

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
