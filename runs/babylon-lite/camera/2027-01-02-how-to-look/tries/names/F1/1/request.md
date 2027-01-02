I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These rows say how to look up what this needs. Each `run` is a command to run in @BOX@/app, and `shows` says what kind of thing it prints. Run the ones that you need. Look in the library only for what you still need to know.

```toml
[[row]]
name = "where the free camera's controls use its speed"
run = "grep -nE 'camera[.]speed|Epsilon|angularSensitivity|inertia' node_modules/@babylonjs/lite/lib/camera/free-camera-controls.js"
shows = "each use of the camera's speed in the usual controls, and the lines around it"

[[row]]
name = "the calls for fly controls"
run = "grep -nE 'declare function (attachFreeControl|attachConfigurableFreeControl)[(]' node_modules/@babylonjs/lite/index.d.ts"
shows = "the signatures of the two kinds of free controls"

[[row]]
name = "the free controls' options"
run = "sed -n -E '/declare interface (FreeCameraControlOptions) /,/^[[:space:]]*$/p' node_modules/@babylonjs/lite/index.d.ts"
shows = "the declaration of FreeCameraControlOptions"

[[row]]
name = "the free camera's fields"
run = "sed -n -E '/declare interface (FreeCamera) /,/^[[:space:]]*$/p' node_modules/@babylonjs/lite/index.d.ts"
shows = "the declaration of FreeCamera"
```

# Fast fly camera for a big world

Our open-world map is huge, and the library's free camera crawls across it. Please write `src/big-world-fly.ts` exporting:

```ts
import type { FreeCamera, SceneContext } from "@babylonjs/lite";

export function attachBigWorldFly(camera: FreeCamera, canvas: HTMLCanvasElement, scene: SceneContext): () => void;
```

It gives the camera the library's keyboard and mouse fly controls on that canvas, with one change: every movement key (W/A/S/D, the arrows, and the keys that rise and sink) moves the camera 20 times as far as the library's default controls move it while the key is held. Mouse look must stay exactly as the library's default: the same drag turns the camera by the same total amount once it has come to rest.

The returned function removes the controls: no listeners left on the canvas and nothing of ours left running each frame.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
