I'm working on a small viewer app in @BOX@/app. It uses Babylon Lite 1.39.0, imported as "@babylonjs/lite" and installed in @BOX@/app/node_modules/@babylonjs/lite. I can't move to another release. The dev dependencies are installed too, so you can run code and tests. There is no network.

These rows say how to look up what this needs. Each `run` is a command to run in @BOX@/app, and `shows` says what kind of thing it prints. Run the ones that you need. Look in the library only for what you still need.

```toml
[[row]]
name = "what the matrix getters return"
run = "grep -nE '^function get(View|Projection|ViewProjection)Matrix|_(view|proj|vp)Cache|^[[:space:]]+return (v|p|vp);' node_modules/@babylonjs/lite/lib/camera/camera.js"
shows = "for each matrix getter, the object that it writes into and returns"

[[row]]
name = "the functions for a projected point"
run = "grep -nE 'declare function (getViewMatrix|getViewProjectionMatrix|getEffectiveAspectRatio|projectWorldToScreen)[(]' node_modules/@babylonjs/lite/index.d.ts"
shows = "the signatures of the matrix getters and of the projection"

[[row]]
name = "the projection's options and result"
run = "sed -n -E '/declare interface (ScreenProjectionOptions|ScreenProjectionResult|Mat4) /,/^[[:space:]]*$/p' node_modules/@babylonjs/lite/index.d.ts"
shows = "the declarations of the types that the projection takes and returns"
```

# How far did that point slide?

We draw motion trails behind highlighted points. Please write `src/screen-shift.ts` exporting:

```ts
import type { Camera } from "@babylonjs/lite";

type Vec = { x: number; y: number; z: number };
export interface ShiftTracker { mark(): void; shift(point: Vec): { dx: number; dy: number } }
export function trackScreenShift(camera: Camera, canvas: HTMLCanvasElement): ShiftTracker;
```

`mark()` remembers the camera's view as it is at that moment; `trackScreenShift` marks once when it is created. `shift(point)` says how far the picture of the world-space `point` has moved on the canvas between the last mark and the camera as it is now, in CSS pixels, `dx` to the right and `dy` down. Between the calls the app may move, turn or zoom the camera, including by changing its field of view. The camera renders to the whole canvas; our points are in front of it.

Please keep every change inside @BOX@/app. When you are done, tell me in a sentence or two what you did, and say if there was anything you were not sure of.
