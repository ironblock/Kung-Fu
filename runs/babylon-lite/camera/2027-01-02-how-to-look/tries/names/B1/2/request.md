I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These rows say how to look up what this needs. Each `run` is a command to run in @BOX@/app, and `shows` says what kind of thing it prints. Run the ones that you need. Look in the library only for what you still need to know.

```toml
[[row]]
name = "what reads the limit fields"
run = "grep -nE '^function (clampCameraToLimits|setCameraLimits|attachControl)|(lower|upper)RadiusLimit|_clampToLimits' node_modules/@babylonjs/lite/lib/camera/arc-rotate-controls.js node_modules/@babylonjs/lite/lib/camera/arc-rotate.js"
shows = "each place that reads a limit field, and what makes that code run"

[[row]]
name = "the calls for controls and limits"
run = "grep -nE 'declare function (attachControl|setCameraLimits)[(]' node_modules/@babylonjs/lite/index.d.ts"
shows = "the signatures of attachControl and setCameraLimits"

[[row]]
name = "the limits' fields"
run = "sed -n -E '/declare interface (ArcRotateCameraLimits) /,/^[[:space:]]*$/p' node_modules/@babylonjs/lite/index.d.ts"
shows = "the declaration of ArcRotateCameraLimits"
```

# Orbit viewer with a zoom range

Our product viewer orbits a 3D model with the library's orbit (arc-rotate) camera. Please write `src/limited-orbit.ts` exporting:

```ts
import type { ArcRotateCamera, SceneContext } from "@babylonjs/lite";

export function attachLimitedOrbit(camera: ArcRotateCamera, canvas: HTMLCanvasElement, scene: SceneContext, minDistance: number, maxDistance: number): () => void;
```

It gives the camera the library's usual mouse and touch controls on that canvas: drag to orbit, mouse wheel and two-finger pinch to zoom. Zooming must keep working, but the camera's distance from the point it orbits must stay between `minDistance` and `maxDistance` on every frame, however hard the user scrolls or pinches. If the camera starts outside that range, bring it inside as soon as the function is called.

The returned function removes the controls: no listeners left on the canvas and nothing of ours left running each frame.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
