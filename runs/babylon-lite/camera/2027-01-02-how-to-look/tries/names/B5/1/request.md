I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These rows say how to look up what this needs. Each `run` is a command to run in @BOX@/app, and `shows` says what kind of thing it prints. Run the ones that you need. Look in the library only for what you still need to know.

```toml
[[row]]
name = "how a projected point is described"
run = "grep -nE 'result[.](behindCamera|offscreen|clipped|x|y|cssX|cssY) =' node_modules/@babylonjs/lite/lib/camera/world-to-screen.js"
shows = "how each flag and each coordinate of the result is worked out"

[[row]]
name = "the functions for a projected point"
run = "grep -nE 'declare function (getViewMatrix|getViewProjectionMatrix|getEffectiveAspectRatio|projectWorldToScreen|resolveCameraViewport)[(]' node_modules/@babylonjs/lite/index.d.ts"
shows = "the signatures of the matrix getters, the viewport and the projection"

[[row]]
name = "the projection's options and result"
run = "sed -n -E '/declare interface (ScreenProjectionOptions|ScreenProjectionResult) /,/^[[:space:]]*$/p' node_modules/@babylonjs/lite/index.d.ts"
shows = "the declarations of the types that the projection takes and returns"
```

# Where to draw a map label

We draw HTML labels over our 3D terrain view. Please write `src/label-position.ts` exporting:

```ts
import type { Camera } from "@babylonjs/lite";

export function labelPosition(camera: Camera, canvas: HTMLCanvasElement, point: { x: number; y: number; z: number }): { x: number; y: number; visible: boolean };
```

The camera renders to the whole canvas. `x` and `y` give where the world-space `point` appears, in CSS pixels from the canvas's top-left corner. `visible` means the point is in front of the camera and inside the picture, however far away it is. Distant mountains beyond the camera's far clipping distance count as visible. A point in front of the camera but outside the picture is not visible, and `x` and `y` still say where it would be, past the edge, for an arrow. A point behind the camera is never visible.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
